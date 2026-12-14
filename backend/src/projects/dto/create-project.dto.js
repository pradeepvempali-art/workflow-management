
const {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsEnum,
  IsDateString,
} = require('class-validator');

const { ProjectStatus } = require('@prisma/client');

class CreateProjectDto {}

IsString()(CreateProjectDto.prototype, 'name');
IsNotEmpty()(CreateProjectDto.prototype, 'name');
MaxLength(150)(CreateProjectDto.prototype, 'name');

IsOptional()(CreateProjectDto.prototype, 'description');
IsString()(CreateProjectDto.prototype, 'description');
MaxLength(1000)(CreateProjectDto.prototype, 'description');

IsOptional()(CreateProjectDto.prototype, 'status');
IsEnum(ProjectStatus)(CreateProjectDto.prototype, 'status');

IsOptional()(CreateProjectDto.prototype, 'startDate');
IsDateString()(CreateProjectDto.prototype, 'startDate');

IsOptional()(CreateProjectDto.prototype, 'dueDate');
IsDateString()(CreateProjectDto.prototype, 'dueDate');

IsOptional()(CreateProjectDto.prototype, 'teamId');
IsString()(CreateProjectDto.prototype, 'teamId');

module.exports = { CreateProjectDto };
