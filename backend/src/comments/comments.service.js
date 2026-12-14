
const {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const { NotificationsService } = require('../notifications/notifications.service');

class CommentsService {
  constructor(prismaService, notificationsService) {
    this.prisma = prismaService;
    this.notificationsService = notificationsService;
  }

  // CHECK WHETHER USER CAN ACCESS THE TASK
  async ensureTaskAccess(task, user) {
    if (!user || !user.userId || !user.role) {
      throw new ForbiddenException('User information missing');
    }

    // ADMIN and MANAGER can access all tasks
    if (['ADMIN', 'MANAGER'].includes(user.role)) {
      return;
    }

    // EMPLOYEE must be assigned to the task
    if (task.assigneeId !== user.userId) {
      throw new ForbiddenException(
        'You do not have access to this task',
      );
    }

    // EMPLOYEE must also be a member of the project
    const projectMembership =
      await this.prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: task.projectId,
            userId: user.userId,
          },
        },
      });

    if (!projectMembership) {
      throw new ForbiddenException(
        'You are not a member of this project',
      );
    }
  }

  // GET TASK AND CHECK ACCESS
  async getAccessibleTask(taskId, user) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.ensureTaskAccess(task, user);

    return task;
  }

  // CHECK WHETHER USER CAN MANAGE A COMMENT
  ensureCommentOwnership(comment, user) {
    if (!user || !user.userId || !user.role) {
      throw new ForbiddenException('User information missing');
    }

    // ADMIN and MANAGER can manage any comment
    if (['ADMIN', 'MANAGER'].includes(user.role)) {
      return;
    }

    // EMPLOYEE can manage only their own comments
    if (comment.authorId !== user.userId) {
      throw new ForbiddenException(
        'You can only modify or delete your own comments',
      );
    }
  }

  // CREATE COMMENT
  async create(taskId, data, user) {
    const task = await this.getAccessibleTask(taskId, user);

    const author = await this.prisma.user.findUnique({
      where: { id: user.userId },
    });

    if (!author || !author.isActive) {
      throw new ForbiddenException(
        'Author not found or inactive',
      );
    }

    if (!data || typeof data.content !== 'string') {
      throw new BadRequestException(
        'Comment content is required',
      );
    }

    const content = data.content.trim();

    if (!content) {
      throw new BadRequestException(
        'Comment content cannot be empty',
      );
    }

    // CREATE COMMENT USING AUTHENTICATED USER ID
    const comment = await this.prisma.comment.create({
      data: {
        content,
        taskId,
        authorId: user.userId,
      },
      include: {
        author: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    // CREATE NOTIFICATION FOR TASK ASSIGNEE
    if (task.assigneeId && task.assigneeId !== user.userId) {
      await this.notificationsService.create({
        title: 'New Comment Added',
        message: `${author.firstName} ${author.lastName} added a comment to your task: ${task.title}`,
        type: 'COMMENT_ADDED',
        recipientId: task.assigneeId,
        actorId: user.userId,
      });
    }

    return comment;
  }

  // GET ALL COMMENTS FOR A TASK
  async findAll(taskId, user) {
    await this.getAccessibleTask(taskId, user);

    return this.prisma.comment.findMany({
      where: { taskId },
      include: {
        author: {
          select: this.getSafeUserSelect(),
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  // GET SINGLE COMMENT
  async findOne(taskId, commentId, user) {
    await this.getAccessibleTask(taskId, user);

    const comment = await this.prisma.comment.findFirst({
      where: {
        id: commentId,
        taskId,
      },
      include: {
        author: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    return comment;
  }

  // UPDATE COMMENT
  async update(taskId, commentId, data, user) {
    const comment = await this.findOne(
      taskId,
      commentId,
      user,
    );

    this.ensureCommentOwnership(comment, user);

    if (!data || typeof data.content !== 'string') {
      throw new BadRequestException(
        'Comment content is required',
      );
    }

    const content = data.content.trim();

    if (!content) {
      throw new BadRequestException(
        'Comment content cannot be empty',
      );
    }

    return this.prisma.comment.update({
      where: { id: commentId },
      data: { content },
      include: {
        author: {
          select: this.getSafeUserSelect(),
        },
      },
    });
  }

  // DELETE COMMENT
  async remove(taskId, commentId, user) {
    const comment = await this.findOne(
      taskId,
      commentId,
      user,
    );

    this.ensureCommentOwnership(comment, user);

    return this.prisma.comment.delete({
      where: { id: commentId },
    });
  }

  // SAFE USER FIELDS
  getSafeUserSelect() {
    return {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    };
  }
}

Injectable()(CommentsService);

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService, NotificationsService],
  CommentsService,
);

module.exports = { CommentsService };
