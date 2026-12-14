
const {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsNotEmpty,
  MaxLength,
} = require('class-validator');

const { TaskStatus, TaskPriority } = require('@prisma/client');

class UpdateTaskDto {}

// Title
IsOptional()(UpdateTaskDto.prototype, 'title');
IsString()(UpdateTaskDto.prototype, 'title');
IsNotEmpty()(UpdateTaskDto.prototype, 'title');
MaxLength(200)(UpdateTaskDto.prototype, 'title');

// Description
IsOptional()(UpdateTaskDto.prototype, 'description');
IsString()(UpdateTaskDto.prototype, 'description');
MaxLength(2000)(UpdateTaskDto.prototype, 'description');

// Project
IsOptional()(UpdateTaskDto.prototype, 'projectId');
IsString()(UpdateTaskDto.prototype, 'projectId');

// Creator
IsOptional()(UpdateTaskDto.prototype, 'creatorId');
IsString()(UpdateTaskDto.prototype, 'creatorId');

// Assignee
IsOptional()(UpdateTaskDto.prototype, 'assigneeId');
IsString()(UpdateTaskDto.prototype, 'assigneeId');

// Status
IsOptional()(UpdateTaskDto.prototype, 'status');
IsEnum(TaskStatus)(UpdateTaskDto.prototype, 'status');

// Priority
IsOptional()(UpdateTaskDto.prototype, 'priority');
IsEnum(TaskPriority)(UpdateTaskDto.prototype, 'priority');

// Dates
IsOptional()(UpdateTaskDto.prototype, 'startDate');
IsDateString()(UpdateTaskDto.prototype, 'startDate');

IsOptional()(UpdateTaskDto.prototype, 'dueDate');
IsDateString()(UpdateTaskDto.prototype, 'dueDate');

// Parent task
IsOptional()(UpdateTaskDto.prototype, 'parentTaskId');
IsString()(UpdateTaskDto.prototype, 'parentTaskId');

module.exports = { UpdateTaskDto };
