const {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
} = require('class-validator');

const { ProjectRole } = require('@prisma/client');

class AddProjectMemberDto {}

// User ID (required)
IsString()(AddProjectMemberDto.prototype, 'userId');
IsNotEmpty()(AddProjectMemberDto.prototype, 'userId');

// Project role (optional; defaults to MEMBER in Prisma)
IsOptional()(AddProjectMemberDto.prototype, 'role');
IsEnum(ProjectRole)(AddProjectMemberDto.prototype, 'role');

module.exports = { AddProjectMemberDto };