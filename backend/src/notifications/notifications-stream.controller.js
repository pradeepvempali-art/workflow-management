const { Controller, Sse, Req, UseGuards } = require('@nestjs/common');
const { filter, map, merge, interval } = require('rxjs');

const { JwtAuthGuard } = require('../auth/jwt-auth.guard');
const { notificationEvents } = require('./notification-events');

// Keeps the connection open through proxies that close quiet connections
const HEARTBEAT_MS = 25000;

class NotificationsStreamController {
  // GET /api/live/notifications
  // The browser keeps this connection open. Each new notification for
  // the logged-in user is sent the moment it is created.
  stream(request) {
    const userId = request.user.userId;

    const userNotifications = notificationEvents.pipe(
      // Only this user's notifications, never anyone else's
      filter((event) => event.recipientId === userId),
      map((event) => ({
        type: 'notification',
        data: event.notification,
      })),
    );

    const heartbeat = interval(HEARTBEAT_MS).pipe(
      map(() => ({ type: 'ping', data: '' })),
    );

    return merge(userNotifications, heartbeat);
  }
}

Controller('live')(NotificationsStreamController);
UseGuards(JwtAuthGuard)(NotificationsStreamController);

const descriptor = Object.getOwnPropertyDescriptor(
  NotificationsStreamController.prototype,
  'stream',
);
Sse('notifications')(NotificationsStreamController.prototype, 'stream', descriptor);
Req()(NotificationsStreamController.prototype, 'stream', 0);

Reflect.defineMetadata('design:paramtypes', [], NotificationsStreamController);
Reflect.defineMetadata(
  'design:paramtypes',
  [Object],
  NotificationsStreamController.prototype,
  'stream',
);

module.exports = { NotificationsStreamController };
