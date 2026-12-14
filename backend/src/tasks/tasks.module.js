
const { Module } = require('@nestjs/common');

const { TasksController } = require('./tasks.controller');
const { TasksService } = require('./tasks.service');
const { PrismaModule } = require('../prisma/prisma.module');
const { ActivityLogsModule } = require('../activity-logs/activity-logs.module');
const { NotificationsModule } = require('../notifications/notifications.module');

class TasksModule {}

Module({
  imports: [
    PrismaModule,
    ActivityLogsModule,
    NotificationsModule,
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})(TasksModule);

module.exports = { TasksModule };
