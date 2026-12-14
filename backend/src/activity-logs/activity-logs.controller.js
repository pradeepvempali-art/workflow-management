
const {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
} = require('@nestjs/common');

const { ActivityLogsService } = require('./activity-logs.service');
const { JwtAuthGuard } = require('../auth/jwt-auth.guard');

class ActivityLogsController {
  constructor(activityLogsService) {
    this.activityLogsService = activityLogsService;
  }

  // CREATE ACTIVITY LOG
  create(data) {
    return this.activityLogsService.create(data);
  }

  // GET PROJECT ACTIVITY LOGS
  findByProject(projectId) {
    return this.activityLogsService.findByProject(projectId);
  }

  // GET TASK ACTIVITY LOGS
  findByTask(taskId) {
    return this.activityLogsService.findByTask(taskId);
  }
}

// Constructor dependency injection
Reflect.defineMetadata(
  'design:paramtypes',
  [ActivityLogsService],
  ActivityLogsController,
);

Controller('activity-logs')(ActivityLogsController);

// Protect all Activity Logs endpoints
UseGuards(JwtAuthGuard)(ActivityLogsController);

// POST /api/activity-logs
Post()(
  ActivityLogsController.prototype,
  'create',
  Object.getOwnPropertyDescriptor(
    ActivityLogsController.prototype,
    'create',
  ),
);
Body()(ActivityLogsController.prototype, 'create', 0);

// GET /api/activity-logs/project/:projectId
Get('project/:projectId')(
  ActivityLogsController.prototype,
  'findByProject',
  Object.getOwnPropertyDescriptor(
    ActivityLogsController.prototype,
    'findByProject',
  ),
);
Param('projectId')(
  ActivityLogsController.prototype,
  'findByProject',
  0,
);

// GET /api/activity-logs/task/:taskId
Get('task/:taskId')(
  ActivityLogsController.prototype,
  'findByTask',
  Object.getOwnPropertyDescriptor(
    ActivityLogsController.prototype,
    'findByTask',
  ),
);
Param('taskId')(
  ActivityLogsController.prototype,
  'findByTask',
  0,
);

// Parameter metadata
Reflect.defineMetadata(
  'design:paramtypes',
  [Object],
  ActivityLogsController.prototype,
  'create',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  ActivityLogsController.prototype,
  'findByProject',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  ActivityLogsController.prototype,
  'findByTask',
);

module.exports = { ActivityLogsController };
