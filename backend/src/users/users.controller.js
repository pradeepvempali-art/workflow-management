
const {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
} = require('@nestjs/common');

const { UsersService } = require('./users.service');
const { CreateUserDto } = require('./dto/create-user.dto');
const { UpdateUserDto } = require('./dto/update-user.dto');

const { JwtAuthGuard } = require('../auth/jwt-auth.guard');
const { RolesGuard } = require('../auth/roles.guard');
const { Roles } = require('../auth/roles.decorator');

@Controller('users')
class UsersController {
  constructor(usersService) {
    this.usersService = usersService;
  }

  // GET /api/users
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  // GET /api/users/:id
  @Get(':id')
  findOne(id) {
    return this.usersService.findOne(id);
  }

  // POST /api/users
  @Post()
  create(body) {
    return this.usersService.create(body);
  }

  // PATCH /api/users/:id
  @Patch(':id')
  update(id, body) {
    return this.usersService.update(id, body);
  }

  // DELETE /api/users/:id
  @Delete(':id')
  remove(id) {
    return this.usersService.remove(id);
  }
}

// Constructor dependency
Reflect.defineMetadata(
  'design:paramtypes',
  [UsersService],
  UsersController,
);

// GET user ID
Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  UsersController.prototype,
  'findOne',
);

Param('id')(UsersController.prototype, 'findOne', 0);

// POST DTO
Reflect.defineMetadata(
  'design:paramtypes',
  [CreateUserDto],
  UsersController.prototype,
  'create',
);

Body()(UsersController.prototype, 'create', 0);

// PATCH parameters
Reflect.defineMetadata(
  'design:paramtypes',
  [String, UpdateUserDto],
  UsersController.prototype,
  'update',
);

Param('id')(UsersController.prototype, 'update', 0);
Body()(UsersController.prototype, 'update', 1);

// DELETE user ID
Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  UsersController.prototype,
  'remove',
);

Param('id')(UsersController.prototype, 'remove', 0);

// ADMIN-only permissions for write operations
const adminRoles = Roles('ADMIN');

const protectedMethods = [
  'create',
  'update',
  'remove',
];

for (const method of protectedMethods) {
  const descriptor = Object.getOwnPropertyDescriptor(
    UsersController.prototype,
    method,
  );

  adminRoles(
    UsersController.prototype,
    method,
    descriptor,
  );

  UseGuards(RolesGuard)(
    UsersController.prototype,
    method,
    descriptor,
  );
}

// JWT authentication required for all Users endpoints
UseGuards(JwtAuthGuard)(UsersController);

module.exports = { UsersController };
