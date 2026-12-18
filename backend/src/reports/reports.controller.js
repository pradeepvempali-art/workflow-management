const { Controller, Get, Req, Query, UseGuards } = require('@nestjs/common');

const { ReportsService } = require('./reports.service');
const { JwtAuthGuard } = require('../auth/jwt-auth.guard');

class ReportsController {
  constructor(reportsService) {
    this.reportsService = reportsService;
  }

  // GET /api/reports?range=7|30|90
  getReport(request, range) {
    return this.reportsService.getReport(request.user, range);
  }

  // GET /api/reports/workload?teamId=...
  getWorkload(request, teamId) {
    return this.reportsService.getWorkload(request.user, teamId);
  }
}

Controller('reports')(ReportsController);
UseGuards(JwtAuthGuard)(ReportsController);

const descriptor = Object.getOwnPropertyDescriptor(ReportsController.prototype, 'getReport');
Get()(ReportsController.prototype, 'getReport', descriptor);
Req()(ReportsController.prototype, 'getReport', 0);
Query('range')(ReportsController.prototype, 'getReport', 1);

const workloadDescriptor = Object.getOwnPropertyDescriptor(ReportsController.prototype, 'getWorkload');
Get('workload')(ReportsController.prototype, 'getWorkload', workloadDescriptor);
Req()(ReportsController.prototype, 'getWorkload', 0);
Query('teamId')(ReportsController.prototype, 'getWorkload', 1);

Reflect.defineMetadata('design:paramtypes', [ReportsService], ReportsController);
Reflect.defineMetadata('design:paramtypes', [Object, String], ReportsController.prototype, 'getWorkload');
Reflect.defineMetadata('design:paramtypes', [Object, String], ReportsController.prototype, 'getReport');

module.exports = { ReportsController };
