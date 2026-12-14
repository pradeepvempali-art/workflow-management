const {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsEnum,
} = require('class-validator');

const { UserRole } = require('@prisma/client');
class CreateUserDto {}

// First name validation
IsString()(CreateUserDto.prototype, 'firstName');
IsNotEmpty()(CreateUserDto.prototype, 'firstName');
MaxLength(100)(CreateUserDto.prototype, 'firstName');

// Last name validation
IsString()(CreateUserDto.prototype, 'lastName');
IsNotEmpty()(CreateUserDto.prototype, 'lastName');
MaxLength(100)(CreateUserDto.prototype, 'lastName');

// Email validation
IsEmail()(CreateUserDto.prototype, 'email');
MaxLength(255)(CreateUserDto.prototype, 'email');

// Password validation
IsString()(CreateUserDto.prototype, 'password');
MinLength(8)(CreateUserDto.prototype, 'password');
MaxLength(72)(CreateUserDto.prototype, 'password');

// Role validation
IsOptional()(CreateUserDto.prototype, 'role');
IsEnum(UserRole)(CreateUserDto.prototype, 'role');

module.exports = { CreateUserDto };