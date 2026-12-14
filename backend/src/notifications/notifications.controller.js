
const {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} = require('@nestjs/common');

const { NotificationsService } = require('./notifications.service');
const { CreateNotificationDto } = require('./dto/create-notification.dto');
const { JwtAuthGuard } = require('../auth/jwt-auth.guard');

class NotificationsController {
  constructor(notificationsService) {
    this.notificationsService = notificationsService;
  }

  async create(body) {
    return this.notificationsService.create(body);
  }

  async findAll(userId) {
    return this.notificationsService.findAll(userId);
  }

  async getUnreadCount(userId) {
    return this.notificationsService.getUnreadCount(userId);
  }

  async markAsRead(notificationId) {
    return this.notificationsService.markAsRead(notificationId);
  }

  async markAllAsRead(userId) {
    return this.notificationsService.markAllAsRead(userId);
  }

  async remove(notificationId) {
    return this.notificationsService.remove(notificationId);
  }
}

// Dependency injection
Reflect.defineMetadata(
  'design:paramtypes',
  [NotificationsService],
  NotificationsController,
);

// Controller
Controller('notifications')(NotificationsController);

// Protect all notification endpoints
UseGuards(JwtAuthGuard)(NotificationsController);

// CREATE
Post()(
  NotificationsController.prototype,
  'create',
  Object.getOwnPropertyDescriptor(
    NotificationsController.prototype,
    'create',
  ),
);

HttpCode(HttpStatus.CREATED)(
  NotificationsController.prototype,
  'create',
  Object.getOwnPropertyDescriptor(
    NotificationsController.prototype,
    'create',
  ),
);

Body()(NotificationsController.prototype, 'create', 0);

// GET ALL
Get('user/:userId')(
  NotificationsController.prototype,
  'findAll',
  Object.getOwnPropertyDescriptor(
    NotificationsController.prototype,
    'findAll',
  ),
);

Param('userId')(NotificationsController.prototype, 'findAll', 0);

// GET UNREAD COUNT
Get('user/:userId/unread-count')(
  NotificationsController.prototype,
  'getUnreadCount',
  Object.getOwnPropertyDescriptor(
    NotificationsController.prototype,
    'getUnreadCount',
  ),
);

Param('userId')(NotificationsController.prototype, 'getUnreadCount', 0);

// MARK SINGLE AS READ
Patch(':id/read')(
  NotificationsController.prototype,
  'markAsRead',
  Object.getOwnPropertyDescriptor(
    NotificationsController.prototype,
    'markAsRead',
  ),
);

Param('id')(NotificationsController.prototype, 'markAsRead', 0);

// MARK ALL AS READ
Patch('user/:userId/read-all')(
  NotificationsController.prototype,
  'markAllAsRead',
  Object.getOwnPropertyDescriptor(
    NotificationsController.prototype,
    'markAllAsRead',
  ),
);

Param('userId')(NotificationsController.prototype, 'markAllAsRead', 0);

// DELETE
Delete(':id')(
  NotificationsController.prototype,
  'remove',
  Object.getOwnPropertyDescriptor(
    NotificationsController.prototype,
    'remove',
  ),
);

Param('id')(NotificationsController.prototype, 'remove', 0);

// Parameter metadata
Reflect.defineMetadata(
  'design:paramtypes',
  [CreateNotificationDto],
  NotificationsController.prototype,
  'create',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  NotificationsController.prototype,
  'findAll',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  NotificationsController.prototype,
  'getUnreadCount',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  NotificationsController.prototype,
  'markAsRead',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  NotificationsController.prototype,
  'markAllAsRead',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  NotificationsController.prototype,
  'remove',
);

module.exports = { NotificationsController };
