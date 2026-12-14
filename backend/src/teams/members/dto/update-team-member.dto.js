
const {
  IsEnum,
  IsNotEmpty,
} = require('class-validator');

const { TeamRole } = require('@prisma/client');

class UpdateTeamMemberDto {}

// Member role
IsEnum(TeamRole)(UpdateTeamMemberDto.prototype, 'role');
IsNotEmpty()(UpdateTeamMemberDto.prototype, 'role');

module.exports = { UpdateTeamMemberDto };
