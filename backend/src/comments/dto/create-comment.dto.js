
const {
  IsString,
  IsNotEmpty,
  MaxLength,
} = require('class-validator');

class CreateCommentDto {
  content;
  authorId;
}

Reflect.decorate(
  [
    IsString(),
    IsNotEmpty(),
    MaxLength(2000),
  ],
  CreateCommentDto.prototype,
  'content',
);

Reflect.decorate(
  [
    IsString(),
    IsNotEmpty(),
  ],
  CreateCommentDto.prototype,
  'authorId',
);

module.exports = { CreateCommentDto };
