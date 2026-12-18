const { Module } = require('@nestjs/common');

const { PrismaModule } = require('../prisma/prisma.module');
const { ReportsController } = require('./reports.controller');
const { ReportsService } = require('./reports.service');

class ReportsModule {}

Module({
  imports: [PrismaModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})(ReportsModule);

module.exports = { ReportsModule };
