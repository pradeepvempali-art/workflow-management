const {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Req,
  Header,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  StreamableFile,
  HttpCode,
  HttpStatus,
} = require('@nestjs/common');
const { FileInterceptor } = require('@nestjs/platform-express');

const { AttachmentsService, MAX_FILE_SIZE } = require('./attachments.service');
const { JwtAuthGuard } = require('../auth/jwt-auth.guard');

// Builds a download header that works for names with any characters
function contentDisposition(fileName) {
  const asciiName = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, "'");
  const encodedName = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`;
}

class AttachmentsController {
  constructor(attachmentsService) {
    this.attachmentsService = attachmentsService;
  }

  // POST /api/tasks/:taskId/attachments  (form field name: "file")
  upload(taskId, file, request) {
    return this.attachmentsService.create(taskId, file, request.user);
  }

  // GET /api/tasks/:taskId/attachments
  findAll(taskId, request) {
    return this.attachmentsService.findAll(taskId, request.user);
  }

  // GET /api/tasks/:taskId/attachments/:attachmentId/download
  async download(taskId, attachmentId, request) {
    const file = await this.attachmentsService.getDownload(
      taskId,
      attachmentId,
      request.user,
    );

    return new StreamableFile(file.stream, {
      type: file.mimeType,
      length: file.size,
      disposition: contentDisposition(file.fileName),
    });
  }

  // DELETE /api/tasks/:taskId/attachments/:attachmentId
  remove(taskId, attachmentId, request) {
    return this.attachmentsService.remove(taskId, attachmentId, request.user);
  }
}

Controller('tasks/:taskId/attachments')(AttachmentsController);
UseGuards(JwtAuthGuard)(AttachmentsController);

function decorateMethod(method, decorators, parameters = []) {
  const descriptor = Object.getOwnPropertyDescriptor(
    AttachmentsController.prototype,
    method,
  );

  decorators.forEach((decorator) =>
    decorator(AttachmentsController.prototype, method, descriptor),
  );

  parameters.forEach(([parameterDecorator, index]) => {
    parameterDecorator(AttachmentsController.prototype, method, index);
  });
}

// Upload: the file is kept in memory (max 10 MB) until access is checked
decorateMethod(
  'upload',
  [
    Post(),
    HttpCode(HttpStatus.CREATED),
    UseInterceptors(
      FileInterceptor('file', {
        limits: { fileSize: MAX_FILE_SIZE, files: 1 },
      }),
    ),
  ],
  [
    [Param('taskId'), 0],
    [UploadedFile(), 1],
    [Req(), 2],
  ],
);

decorateMethod('findAll', [Get()], [
  [Param('taskId'), 0],
  [Req(), 1],
]);

decorateMethod(
  'download',
  [
    Get(':attachmentId/download'),
    // Stop browsers from guessing the type and running file content
    Header('X-Content-Type-Options', 'nosniff'),
    Header('Cache-Control', 'private, no-store'),
  ],
  [
    [Param('taskId'), 0],
    [Param('attachmentId'), 1],
    [Req(), 2],
  ],
);

decorateMethod('remove', [Delete(':attachmentId')], [
  [Param('taskId'), 0],
  [Param('attachmentId'), 1],
  [Req(), 2],
]);

Reflect.defineMetadata(
  'design:paramtypes',
  [AttachmentsService],
  AttachmentsController,
);

const metadata = {
  upload: [String, Object, Object],
  findAll: [String, Object],
  download: [String, String, Object],
  remove: [String, String, Object],
};

for (const [method, types] of Object.entries(metadata)) {
  Reflect.defineMetadata(
    'design:paramtypes',
    types,
    AttachmentsController.prototype,
    method,
  );
}

module.exports = { AttachmentsController, contentDisposition };
