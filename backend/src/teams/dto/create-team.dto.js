
const {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
} = require('class-validator');

class CreateTeamDto {}

// Team name
IsString()(CreateTeamDto.prototype, 'name');
IsNotEmpty()(CreateTeamDto.prototype, 'name');
MaxLength(100)(CreateTeamDto.prototype, 'name');

// Team description
IsOptional()(CreateTeamDto.prototype, 'description');
IsString()(CreateTeamDto.prototype, 'description');
MaxLength(500)(CreateTeamDto.prototype, 'description');

// Team creator ID
IsString()(CreateTeamDto.prototype, 'createdById');
IsNotEmpty()(CreateTeamDto.prototype, 'createdById');

module.exports = { CreateTeamDto };
