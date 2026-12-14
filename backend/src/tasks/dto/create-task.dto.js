
const {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsDateString,
  MaxLength,
} = require('class-validator');

const { TaskStatus, TaskPriority } = require('@prisma/client');

class CreateTaskDto {}

IsString()(CreateTaskDto.prototype, 'title');
IsNotEmpty()(CreateTaskDto.prototype, 'title');
MaxLength(200)(CreateTaskDto.prototype, 'title');

IsOptional()(CreateTaskDto.prototype, 'description');
IsString()(CreateTaskDto.prototype, 'description');
MaxLength(2000)(CreateTaskDto.prototype, 'description');

IsOptional()(CreateTaskDto.prototype, 'status');
IsEnum(TaskStatus)(CreateTaskDto.prototype, 'status');

IsOptional()(CreateTaskDto.prototype, 'priority');
IsEnum(TaskPriority)(CreateTaskDto.prototype, 'priority');

IsString()(CreateTaskDto.prototype, 'projectId');
IsNotEmpty()(CreateTaskDto.prototype, 'projectId');

IsString()(CreateTaskDto.prototype, 'creatorId');
IsNotEmpty()(CreateTaskDto.prototype, 'creatorId');

IsOptional()(CreateTaskDto.prototype, 'assigneeId');
IsString()(CreateTaskDto.prototype, 'assigneeId');

IsOptional()(CreateTaskDto.prototype, 'parentTaskId');
IsString()(CreateTaskDto.prototype, 'parentTaskId');

IsOptional()(CreateTaskDto.prototype, 'startDate');
IsDateString()(CreateTaskDto.prototype, 'startDate');

IsOptional()(CreateTaskDto.prototype, 'dueDate');
IsDateString()(CreateTaskDto.prototype, 'dueDate');

module.exports = { CreateTaskDto };
