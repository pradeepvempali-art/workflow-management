const { Module } = require('@nestjs/common');

const { PrismaModule } = require('../prisma/prisma.module');
const { NotificationsModule } = require('../notifications/notifications.module');

const { ProjectsService } = require('./projects.service');
const { ProjectsController } = require('./projects.controller');

class ProjectsModule {}

Module({
  imports: [
    PrismaModule,
    NotificationsModule,
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})(ProjectsModule);

module.exports = { ProjectsModule };