const { IsEnum } = require('class-validator');
const { ProjectRole } = require('@prisma/client');

class UpdateProjectMemberDto {}

// Role is required when updating a project member
IsEnum(ProjectRole)(UpdateProjectMemberDto.prototype, 'role');

module.exports = { UpdateProjectMemberDto };