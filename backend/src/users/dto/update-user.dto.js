const {
  IsEmail,
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  MaxLength,
  MinLength,
} = require('class-validator');

const { UserRole } = require('@prisma/client');

class UpdateUserDto {}

// First name
IsOptional()(UpdateUserDto.prototype, 'firstName');
IsString()(UpdateUserDto.prototype, 'firstName');
MaxLength(100)(UpdateUserDto.prototype, 'firstName');

// Last name
IsOptional()(UpdateUserDto.prototype, 'lastName');
IsString()(UpdateUserDto.prototype, 'lastName');
MaxLength(100)(UpdateUserDto.prototype, 'lastName');

// Email
IsOptional()(UpdateUserDto.prototype, 'email');
IsEmail()(UpdateUserDto.prototype, 'email');
MaxLength(255)(UpdateUserDto.prototype, 'email');

// Role
IsOptional()(UpdateUserDto.prototype, 'role');
IsEnum(UserRole)(UpdateUserDto.prototype, 'role');

// Active status
IsOptional()(UpdateUserDto.prototype, 'isActive');
IsBoolean()(UpdateUserDto.prototype, 'isActive');

module.exports = { UpdateUserDto };