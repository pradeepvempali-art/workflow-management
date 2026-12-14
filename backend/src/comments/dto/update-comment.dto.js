
const {
  IsString,
  IsNotEmpty,
  MaxLength,
} = require('class-validator');

class UpdateCommentDto {
  content;
}

Reflect.decorate(
  [
    IsString(),
    IsNotEmpty(),
    MaxLength(2000),
  ],
  UpdateCommentDto.prototype,
  'content',
);

module.exports = { UpdateCommentDto };
