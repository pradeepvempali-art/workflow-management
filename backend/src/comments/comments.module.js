
const { Module } = require('@nestjs/common');

const { PrismaModule } = require('../prisma/prisma.module');
const { NotificationsModule } = require('../notifications/notifications.module');

const { CommentsController } = require('./comments.controller');
const { CommentsService } = require('./comments.service');

class CommentsModule {}

Module({
  imports: [
    PrismaModule,
    NotificationsModule,
  ],
  controllers: [CommentsController],
  providers: [CommentsService],
  exports: [CommentsService],
})(CommentsModule);

module.exports = { CommentsModule };
