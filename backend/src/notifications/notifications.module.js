const { Module } = require('@nestjs/common');

const { PrismaModule } = require('../prisma/prisma.module');
const { NotificationsController } = require('./notifications.controller');
const { NotificationsService } = require('./notifications.service');
const {
  NotificationsStreamController,
} = require('./notifications-stream.controller');

class NotificationsModule {}

Module({
  imports: [PrismaModule],
  controllers: [NotificationsController, NotificationsStreamController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})(NotificationsModule);

module.exports = { NotificationsModule };