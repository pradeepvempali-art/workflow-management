
const {
  IsString,
  IsOptional,
  IsNotEmpty,
  MaxLength,
  IsEnum,
  IsDateString,
} = require('class-validator');

const { ProjectStatus } = require('@prisma/client');

class UpdateProjectDto {}

IsOptional()(UpdateProjectDto.prototype, 'name');
IsString()(UpdateProjectDto.prototype, 'name');
IsNotEmpty()(UpdateProjectDto.prototype, 'name');
MaxLength(150)(UpdateProjectDto.prototype, 'name');

IsOptional()(UpdateProjectDto.prototype, 'description');
IsString()(UpdateProjectDto.prototype, 'description');
MaxLength(1000)(UpdateProjectDto.prototype, 'description');

IsOptional()(UpdateProjectDto.prototype, 'status');
IsEnum(ProjectStatus)(UpdateProjectDto.prototype, 'status');

IsOptional()(UpdateProjectDto.prototype, 'startDate');
IsDateString()(UpdateProjectDto.prototype, 'startDate');

IsOptional()(UpdateProjectDto.prototype, 'dueDate');
IsDateString()(UpdateProjectDto.prototype, 'dueDate');

IsOptional()(UpdateProjectDto.prototype, 'teamId');
IsString()(UpdateProjectDto.prototype, 'teamId');

IsOptional()(UpdateProjectDto.prototype, 'actorId');
IsString()(UpdateProjectDto.prototype, 'actorId');
IsNotEmpty()(UpdateProjectDto.prototype, 'actorId');

module.exports = { UpdateProjectDto };
