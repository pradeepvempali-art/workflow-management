
const {
  IsString,
  IsOptional,
  IsNotEmpty,
  MaxLength,
} = require('class-validator');

class UpdateTeamDto {}

// Team name
IsOptional()(UpdateTeamDto.prototype, 'name');
IsString()(UpdateTeamDto.prototype, 'name');
IsNotEmpty()(UpdateTeamDto.prototype, 'name');
MaxLength(100)(UpdateTeamDto.prototype, 'name');

// Team description
IsOptional()(UpdateTeamDto.prototype, 'description');
IsString()(UpdateTeamDto.prototype, 'description');
MaxLength(500)(UpdateTeamDto.prototype, 'description');

module.exports = { UpdateTeamDto };
