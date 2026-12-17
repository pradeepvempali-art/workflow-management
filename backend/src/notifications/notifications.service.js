const {
  Injectable,
  NotFoundException,
  BadRequestException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const { publishNotification } = require('./notification-events');

class NotificationsService {
  constructor(prismaService) {
    this.prisma = prismaService;
  }

  // CREATE NOTIFICATION
  async create(data) {
    const recipient = await this.prisma.user.findUnique({
      where: { id: data.recipientId },
    });

    if (!recipient || !recipient.isActive) {
      throw new BadRequestException(
        'Recipient not found or inactive',
      );
    }

    if (data.actorId) {
      const actor = await this.prisma.user.findUnique({
        where: { id: data.actorId },
      });

      if (!actor || !actor.isActive) {
        throw new BadRequestException(
          'Actor not found or inactive',
        );
      }
    }

    const title = data.title?.trim();
    const message = data.message?.trim();

    if (!title || !message) {
      throw new BadRequestException(
        'Notification title and message are required',
      );
    }

    if (!Object.values({
      TASK_ASSIGNED: 'TASK_ASSIGNED',
      TASK_UPDATED: 'TASK_UPDATED',
      COMMENT_ADDED: 'COMMENT_ADDED',
      PROJECT_UPDATED: 'PROJECT_UPDATED',
    }).includes(data.type)) {
      throw new BadRequestException(
        'Invalid notification type',
      );
    }

    const notification = await this.prisma.notification.create({
      data: {
        title,
        message,
        type: data.type,
        recipientId: data.recipientId,
        actorId: data.actorId || null,
      },
      include: {
        recipient: {
          select: this.getSafeUserSelect(),
        },
        actor: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    // Send it straight to the recipient's open browser tabs
    publishNotification(notification);

    return notification;
  }

  // GET ALL NOTIFICATIONS FOR A USER
  async findAll(userId) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.notification.findMany({
      where: {
        recipientId: userId,
      },
      include: {
        actor: {
          select: this.getSafeUserSelect(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // GET UNREAD NOTIFICATION COUNT
  async getUnreadCount(userId) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.notification.count({
      where: {
        recipientId: userId,
        isRead: false,
      },
    });
  }

  // MARK SINGLE NOTIFICATION AS READ
  async markAsRead(notificationId) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: {
        id: notificationId,
      },
      data: {
        isRead: true,
      },
    });
  }

  // MARK ALL NOTIFICATIONS AS READ
  async markAllAsRead(userId) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.notification.updateMany({
      where: {
        recipientId: userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });
  }

  // DELETE NOTIFICATION
  async remove(notificationId) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.delete({
      where: {
        id: notificationId,
      },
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

Injectable()(NotificationsService);

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService],
  NotificationsService,
);

module.exports = { NotificationsService };