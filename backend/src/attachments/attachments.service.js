const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const {
  ActivityLogsService,
} = require('../activity-logs/activity-logs.service');

// ---------------- SETTINGS ----------------

// Biggest file a user can upload (10 MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Where files are saved. Change with UPLOAD_DIR in .env
const UPLOAD_DIR = path.resolve(
  process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'),
);

// Only these file types can be uploaded.
// HTML, SVG and program files are left out on purpose, because
// a browser could run code inside them.
const ALLOWED_FILE_TYPES = {
  '.pdf': ['application/pdf'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.gif': ['image/gif'],
  '.webp': ['image/webp'],
  '.txt': ['text/plain'],
  '.csv': ['text/csv', 'application/vnd.ms-excel', 'text/plain'],
  '.doc': ['application/msword'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ],
  '.zip': ['application/zip', 'application/x-zip-compressed'],
};

class AttachmentsService {
  constructor(prismaService, activityLogsService) {
    this.prisma = prismaService;
    this.activityLogsService = activityLogsService;
  }

  getSafeUserSelect() {
    return {
      id: true,
      firstName: true,
      lastName: true,
    };
  }

  isManager(user) {
    return Boolean(user) && ['ADMIN', 'MANAGER'].includes(user.role);
  }

  // Same rules as comments: managers see every task,
  // employees only tasks assigned to them in their projects
  async getAccessibleTask(taskId, user) {
    if (!user || !user.userId || !user.role) {
      throw new ForbiddenException('User information missing');
    }

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        title: true,
        projectId: true,
        assigneeId: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (this.isManager(user)) {
      return task;
    }

    if (task.assigneeId !== user.userId) {
      throw new ForbiddenException('You do not have access to this task');
    }

    const membership = await this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: task.projectId,
          userId: user.userId,
        },
      },
      select: { id: true },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this project');
    }

    return task;
  }

  async getAttachment(taskId, attachmentId) {
    const attachment = await this.prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: { uploader: { select: this.getSafeUserSelect() } },
    });

    // Also check the task, so an id from another task cannot be used here
    if (!attachment || attachment.taskId !== taskId) {
      throw new NotFoundException('Attachment not found');
    }

    return attachment;
  }

  // Keep the name readable, but remove folders and odd characters
  cleanFileName(originalName) {
    let name = String(originalName || 'file');

    // The upload library reads names as Latin-1, which garbles Hindi and
    // other non-English names. Read them again as UTF-8 when that is valid.
    if (/[\u0080-\u00ff]/.test(name) && !/[^\u0000-\u00ff]/.test(name)) {
      const decoded = Buffer.from(name, 'latin1').toString('utf8');
      if (!decoded.includes('\uFFFD')) {
        name = decoded;
      }
    }

    const baseName = path.basename(name);
    const cleaned = baseName
      .replace(/[\u0000-\u001f\u007f"\\/<>:|?*]/g, '_')
      .trim()
      .slice(0, 200);

    return cleaned || 'file';
  }

  checkFile(file) {
    if (!file || !file.buffer) {
      throw new BadRequestException('Please choose a file to upload');
    }

    if (file.size === 0) {
      throw new BadRequestException('The file is empty');
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('The file is larger than 10 MB');
    }

    const extension = path.extname(file.originalname || '').toLowerCase();
    const allowedMimeTypes = ALLOWED_FILE_TYPES[extension];

    if (!allowedMimeTypes) {
      throw new BadRequestException(
        `This file type is not allowed. Allowed: ${Object.keys(
          ALLOWED_FILE_TYPES,
        ).join(', ')}`,
      );
    }

    // Some browsers send a general type for office files, so accept that too
    const mimeType = String(file.mimetype || '').toLowerCase();

    if (
      !allowedMimeTypes.includes(mimeType) &&
      mimeType !== 'application/octet-stream'
    ) {
      throw new BadRequestException(
        'The file content does not match its extension',
      );
    }

    return { extension, mimeType: allowedMimeTypes[0] };
  }

  // ---------------- UPLOAD ----------------

  async create(taskId, file, user) {
    // Check access before anything is written to disk
    const task = await this.getAccessibleTask(taskId, user);
    const { extension, mimeType } = this.checkFile(file);

    // The file on disk gets a random name, never the user's name
    const storedName = `${randomUUID()}${extension}`;
    const filePath = path.join(UPLOAD_DIR, storedName);

    await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.promises.writeFile(filePath, file.buffer, { flag: 'wx' });

    let attachment;

    try {
      attachment = await this.prisma.attachment.create({
        data: {
          fileName: this.cleanFileName(file.originalname),
          storedName,
          mimeType,
          size: file.size,
          taskId: task.id,
          uploaderId: user.userId,
        },
        include: { uploader: { select: this.getSafeUserSelect() } },
      });
    } catch (error) {
      // Saving to the database failed, so remove the file again
      await fs.promises.unlink(filePath).catch(() => {});
      throw error;
    }

    await this.activityLogsService
      .create({
        action: 'ATTACHMENT_ADDED',
        details: `File "${attachment.fileName}" added to task "${task.title}"`,
        projectId: task.projectId,
        taskId: task.id,
        actorId: user.userId,
      })
      .catch(() => {});

    return this.toResponse(attachment);
  }

  // ---------------- LIST ----------------

  async findAll(taskId, user) {
    await this.getAccessibleTask(taskId, user);

    const attachments = await this.prisma.attachment.findMany({
      where: { taskId },
      include: { uploader: { select: this.getSafeUserSelect() } },
      orderBy: { createdAt: 'desc' },
    });

    return attachments.map((attachment) => this.toResponse(attachment));
  }

  // ---------------- DOWNLOAD ----------------

  async getDownload(taskId, attachmentId, user) {
    await this.getAccessibleTask(taskId, user);
    const attachment = await this.getAttachment(taskId, attachmentId);

    const filePath = path.join(UPLOAD_DIR, path.basename(attachment.storedName));

    try {
      await fs.promises.access(filePath, fs.constants.R_OK);
    } catch {
      throw new NotFoundException('The file is missing on the server');
    }

    return {
      stream: fs.createReadStream(filePath),
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      size: attachment.size,
    };
  }

  // ---------------- DELETE ----------------

  async remove(taskId, attachmentId, user) {
    const task = await this.getAccessibleTask(taskId, user);
    const attachment = await this.getAttachment(taskId, attachmentId);

    // Managers can delete any file; others only their own
    if (!this.isManager(user) && attachment.uploaderId !== user.userId) {
      throw new ForbiddenException('You can delete only files you uploaded');
    }

    await this.prisma.attachment.delete({ where: { id: attachment.id } });

    await fs.promises
      .unlink(path.join(UPLOAD_DIR, path.basename(attachment.storedName)))
      .catch(() => {});

    await this.activityLogsService
      .create({
        action: 'ATTACHMENT_DELETED',
        details: `File "${attachment.fileName}" removed from task "${task.title}"`,
        projectId: task.projectId,
        taskId: task.id,
        actorId: user.userId,
      })
      .catch(() => {});

    return { message: 'Attachment deleted successfully' };
  }

  // Never send the stored file name to the browser
  toResponse(attachment) {
    return {
      id: attachment.id,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      size: attachment.size,
      taskId: attachment.taskId,
      uploaderId: attachment.uploaderId,
      uploader: attachment.uploader,
      createdAt: attachment.createdAt,
    };
  }
}

Injectable()(AttachmentsService);

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService, ActivityLogsService],
  AttachmentsService,
);

module.exports = {
  AttachmentsService,
  MAX_FILE_SIZE,
  ALLOWED_FILE_TYPES,
};
