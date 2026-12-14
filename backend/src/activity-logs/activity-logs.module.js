
const { Module } = require('@nestjs/common');
const { PrismaModule } = require('../prisma/prisma.module');
const { ActivityLogsController } = require('./activity-logs.controller');
const { ActivityLogsService } = require('./activity-logs.service');

class ActivityLogsModule {}

Module({
  imports: [PrismaModule],
  controllers: [ActivityLogsController],
  providers: [ActivityLogsService],
  exports: [ActivityLogsService],
})(ActivityLogsModule);

module.exports = { ActivityLogsModule };
