
const {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsDateString,
  MaxLength,
} = require('class-validator');

const { TaskStatus, TaskPriority } = require('@prisma/client');

class CreateSubtaskDto {}

// Title
IsString()(CreateSubtaskDto.prototype, 'title');
IsNotEmpty()(CreateSubtaskDto.prototype, 'title');
MaxLength(200)(CreateSubtaskDto.prototype, 'title');

// Description
IsOptional()(CreateSubtaskDto.prototype, 'description');
IsString()(CreateSubtaskDto.prototype, 'description');
MaxLength(2000)(CreateSubtaskDto.prototype, 'description');

// Status
IsOptional()(CreateSubtaskDto.prototype, 'status');
IsEnum(TaskStatus)(CreateSubtaskDto.prototype, 'status');

// Priority
IsOptional()(CreateSubtaskDto.prototype, 'priority');
IsEnum(TaskPriority)(CreateSubtaskDto.prototype, 'priority');

// Creator
IsOptional()(CreateSubtaskDto.prototype, 'creatorId');
IsString()(CreateSubtaskDto.prototype, 'creatorId');

// Assignee
IsOptional()(CreateSubtaskDto.prototype, 'assigneeId');
IsString()(CreateSubtaskDto.prototype, 'assigneeId');

// Dates
IsOptional()(CreateSubtaskDto.prototype, 'startDate');
IsDateString()(CreateSubtaskDto.prototype, 'startDate');

IsOptional()(CreateSubtaskDto.prototype, 'dueDate');
IsDateString()(CreateSubtaskDto.prototype, 'dueDate');

module.exports = { CreateSubtaskDto };
