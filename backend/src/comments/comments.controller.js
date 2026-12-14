
const {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} = require('@nestjs/common');

const { CommentsService } = require('./comments.service');
const { CreateCommentDto } = require('./dto/create-comment.dto');
const { UpdateCommentDto } = require('./dto/update-comment.dto');
const { JwtAuthGuard } = require('../auth/jwt-auth.guard');

class CommentsController {
  constructor(commentsService) {
    this.commentsService = commentsService;
  }

  // CREATE COMMENT
  create(taskId, data, request) {
    return this.commentsService.create(
      taskId,
      data,
      request.user,
    );
  }

  // GET ALL COMMENTS
  findAll(taskId, request) {
    return this.commentsService.findAll(
      taskId,
      request.user,
    );
  }

  // GET SINGLE COMMENT
  findOne(taskId, commentId, request) {
    return this.commentsService.findOne(
      taskId,
      commentId,
      request.user,
    );
  }

  // UPDATE COMMENT
  update(taskId, commentId, data, request) {
    return this.commentsService.update(
      taskId,
      commentId,
      data,
      request.user,
    );
  }

  // DELETE COMMENT
  remove(taskId, commentId, request) {
    return this.commentsService.remove(
      taskId,
      commentId,
      request.user,
    );
  }
}

// Controller route
Controller('tasks/:taskId/comments')(CommentsController);

// Protect all Comments endpoints
UseGuards(JwtAuthGuard)(CommentsController);

// CREATE
Post()(
  CommentsController.prototype,
  'create',
  Object.getOwnPropertyDescriptor(CommentsController.prototype, 'create'),
);
Param('taskId')(CommentsController.prototype, 'create', 0);
Body()(CommentsController.prototype, 'create', 1);
Req()(CommentsController.prototype, 'create', 2);

// GET ALL
Get()(
  CommentsController.prototype,
  'findAll',
  Object.getOwnPropertyDescriptor(CommentsController.prototype, 'findAll'),
);
Param('taskId')(CommentsController.prototype, 'findAll', 0);
Req()(CommentsController.prototype, 'findAll', 1);

// GET SINGLE
Get(':commentId')(
  CommentsController.prototype,
  'findOne',
  Object.getOwnPropertyDescriptor(CommentsController.prototype, 'findOne'),
);
Param('taskId')(CommentsController.prototype, 'findOne', 0);
Param('commentId')(CommentsController.prototype, 'findOne', 1);
Req()(CommentsController.prototype, 'findOne', 2);

// UPDATE
Patch(':commentId')(
  CommentsController.prototype,
  'update',
  Object.getOwnPropertyDescriptor(CommentsController.prototype, 'update'),
);
Param('taskId')(CommentsController.prototype, 'update', 0);
Param('commentId')(CommentsController.prototype, 'update', 1);
Body()(CommentsController.prototype, 'update', 2);
Req()(CommentsController.prototype, 'update', 3);

// DELETE
Delete(':commentId')(
  CommentsController.prototype,
  'remove',
  Object.getOwnPropertyDescriptor(CommentsController.prototype, 'remove'),
);
Param('taskId')(CommentsController.prototype, 'remove', 0);
Param('commentId')(CommentsController.prototype, 'remove', 1);
Req()(CommentsController.prototype, 'remove', 2);

// Constructor dependency injection metadata
Reflect.defineMetadata(
  'design:paramtypes',
  [CommentsService],
  CommentsController,
);

// Method parameter validation metadata
Reflect.defineMetadata(
  'design:paramtypes',
  [String, CreateCommentDto, Object],
  CommentsController.prototype,
  'create',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String, Object],
  CommentsController.prototype,
  'findAll',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String, String, Object],
  CommentsController.prototype,
  'findOne',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String, String, UpdateCommentDto, Object],
  CommentsController.prototype,
  'update',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [String, String, Object],
  CommentsController.prototype,
  'remove',
);

module.exports = { CommentsController };
