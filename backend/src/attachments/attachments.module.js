const { Module } = require('@nestjs/common');

const { PrismaModule } = require('../prisma/prisma.module');
const { ActivityLogsModule } = require('../activity-logs/activity-logs.module');

const { AttachmentsController } = require('./attachments.controller');
const { AttachmentsService } = require('./attachments.service');

class AttachmentsModule {}

Module({
  imports: [PrismaModule, ActivityLogsModule],
  controllers: [AttachmentsController],
  providers: [AttachmentsService],
})(AttachmentsModule);

module.exports = { AttachmentsModule };
