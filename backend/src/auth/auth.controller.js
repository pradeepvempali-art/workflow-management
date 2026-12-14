
const {
  Controller,
  Post,
  Body,
  Get,
  Req,
  UseGuards,
} = require('@nestjs/common');

const { AuthService } = require('./auth.service');
const { JwtAuthGuard } = require('./jwt-auth.guard');

class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  // POST /api/auth/login
  login(body) {
    return this.authService.login(
      body.email,
      body.password,
    );
  }

  // GET /api/auth/me
  getProfile(request) {
    return this.authService.getProfile(
      request.user.userId,
    );
  }
}

// Controller
Controller('auth')(AuthController);

// Login route
Post('login')(
  AuthController.prototype,
  'login',
  Object.getOwnPropertyDescriptor(
    AuthController.prototype,
    'login',
  ),
);

Body()(AuthController.prototype, 'login', 0);

// Current user route
Get('me')(
  AuthController.prototype,
  'getProfile',
  Object.getOwnPropertyDescriptor(
    AuthController.prototype,
    'getProfile',
  ),
);

// Protect only the profile endpoint
UseGuards(JwtAuthGuard)(
  AuthController.prototype,
  'getProfile',
  Object.getOwnPropertyDescriptor(
    AuthController.prototype,
    'getProfile',
  ),
);

Req()(AuthController.prototype, 'getProfile', 0);

// Dependency injection metadata
Reflect.defineMetadata(
  'design:paramtypes',
  [AuthService],
  AuthController,
);

Reflect.defineMetadata(
  'design:paramtypes',
  [Object],
  AuthController.prototype,
  'login',
);

Reflect.defineMetadata(
  'design:paramtypes',
  [Object],
  AuthController.prototype,
  'getProfile',
);

module.exports = { AuthController };
