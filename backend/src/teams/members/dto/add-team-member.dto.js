
const {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
} = require('class-validator');

const { TeamRole } = require('@prisma/client');

class AddTeamMemberDto {}

// User ID
IsString()(AddTeamMemberDto.prototype, 'userId');
IsNotEmpty()(AddTeamMemberDto.prototype, 'userId');

// Team member role
IsOptional()(AddTeamMemberDto.prototype, 'role');
IsEnum(TeamRole)(AddTeamMemberDto.prototype, 'role');

module.exports = { AddTeamMemberDto };
