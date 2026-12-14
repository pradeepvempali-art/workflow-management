const {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
} = require('class-validator');

const { NotificationType } = require('@prisma/client');

class CreateNotificationDto {
  constructor() {
    this.title = undefined;
    this.message = undefined;
    this.type = undefined;
    this.recipientId = undefined;
    this.actorId = undefined;
  }
}

IsString()(CreateNotificationDto.prototype, 'title');
IsNotEmpty()(CreateNotificationDto.prototype, 'title');

IsString()(CreateNotificationDto.prototype, 'message');
IsNotEmpty()(CreateNotificationDto.prototype, 'message');

IsEnum(NotificationType)(CreateNotificationDto.prototype, 'type');

IsString()(CreateNotificationDto.prototype, 'recipientId');
IsNotEmpty()(CreateNotificationDto.prototype, 'recipientId');

IsOptional()(CreateNotificationDto.prototype, 'actorId');
IsString()(CreateNotificationDto.prototype, 'actorId');

module.exports = { CreateNotificationDto };