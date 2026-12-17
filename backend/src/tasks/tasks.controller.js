
require('reflect-metadata');

const {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Req,
  Query,
} = require('@nestjs/common');

const { TasksService } = require('./tasks.service');
const { CreateTaskDto } = require('./dto/create-task.dto');
const { UpdateTaskDto } = require('./dto/update-task.dto');
const { CreateSubtaskDto } = require('./dto/create-subtask.dto');
const { JwtAuthGuard } = require('../auth/jwt-auth.guard');

class TasksController {
  constructor(tasksService) {
    this.tasksService = tasksService;
  }

  getDashboardSummary(request) {
    return this.tasksService.getDashboardSummary(request.user);
  }

  findAll(request, query) {
    return this.tasksService.findAll(request.user, query);
  }

  findOne(id, request) {
    return this.tasksService.findOne(id, request.user);
  }

  create(data, request) {
    return this.tasksService.create(data, request.user);
  }

  update(id, data, request) {
    return this.tasksService.update(id, data, request.user);
  }

  remove(id, request) {
    return this.tasksService.remove(id, request.user);
  }

  createSubtask(id, data, request) {
    return this.tasksService.createSubtask(id, data, request.user);
  }

  findSubtasks(id, request) {
    return this.tasksService.findSubtasks(id, request.user);
  }

  updateSubtask(id, subtaskId, data, request) {
    return this.tasksService.updateSubtask(
      id,
      subtaskId,
      data,
      request.user,
    );
  }

  removeSubtask(id, subtaskId, request) {
    return this.tasksService.removeSubtask(
      id,
      subtaskId,
      request.user,
    );
  }
}

Controller('tasks')(TasksController);
UseGuards(JwtAuthGuard)(TasksController);

function decorateMethod(method, decorator, parameters = []) {
  const descriptor = Object.getOwnPropertyDescriptor(
    TasksController.prototype,
    method,
  );

  decorator(TasksController.prototype, method, descriptor);

  parameters.forEach(([parameterDecorator, index]) => {
    parameterDecorator(TasksController.prototype, method, index);
  });
}

// Dashboard
decorateMethod('getDashboardSummary', Get('dashboard/summary'), [
  [Req(), 0],
]);

// Task routes
decorateMethod('findAll', Get(), [
  [Req(), 0],
  [Query(), 1],
]);

decorateMethod('findOne', Get(':id'), [
  [Param('id'), 0],
  [Req(), 1],
]);

decorateMethod('create', Post(), [
  [Body(), 0],
  [Req(), 1],
]);

decorateMethod('update', Patch(':id'), [
  [Param('id'), 0],
  [Body(), 1],
  [Req(), 2],
]);

decorateMethod('remove', Delete(':id'), [
  [Param('id'), 0],
  [Req(), 1],
]);

// Subtask routes
decorateMethod('createSubtask', Post(':id/subtasks'), [
  [Param('id'), 0],
  [Body(), 1],
  [Req(), 2],
]);

decorateMethod('findSubtasks', Get(':id/subtasks'), [
  [Param('id'), 0],
  [Req(), 1],
]);

decorateMethod('updateSubtask', Patch(':id/subtasks/:subtaskId'), [
  [Param('id'), 0],
  [Param('subtaskId'), 1],
  [Body(), 2],
  [Req(), 3],
]);

decorateMethod('removeSubtask', Delete(':id/subtasks/:subtaskId'), [
  [Param('id'), 0],
  [Param('subtaskId'), 1],
  [Req(), 2],
]);

// Dependency injection metadata
Reflect.defineMetadata(
  'design:paramtypes',
  [TasksService],
  TasksController,
);

// Method parameter metadata
const metadata = {
  getDashboardSummary: [Object],
  findAll: [Object, Object],
  findOne: [String, Object],
  create: [CreateTaskDto, Object],
  update: [String, UpdateTaskDto, Object],
  remove: [String, Object],
  createSubtask: [String, CreateSubtaskDto, Object],
  findSubtasks: [String, Object],
  updateSubtask: [String, String, UpdateTaskDto, Object],
  removeSubtask: [String, String, Object],
};

for (const [method, types] of Object.entries(metadata)) {
  Reflect.defineMetadata(
    'design:paramtypes',
    types,
    TasksController.prototype,
    method,
  );
}

module.exports = { TasksController };
