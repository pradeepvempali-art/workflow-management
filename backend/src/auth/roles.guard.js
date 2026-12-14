
const {
  Injectable,
  CanActivate,
  ExecutionContext,
} = require('@nestjs/common');

const { Reflector } = require('@nestjs/core');
const { ROLES_KEY } = require('./roles.decorator');

class RolesGuard {
  constructor(reflector) {
    this.reflector = reflector;
  }

  canActivate(context) {
    const requiredRoles = this.reflector.getAllAndOverride(
      ROLES_KEY,
      [
        context.getHandler(),
        context.getClass(),
      ],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.role) {
      return false;
    }

    return requiredRoles.includes(user.role);
  }
}

Injectable()(RolesGuard);

Reflect.defineMetadata(
  'design:paramtypes',
  [Reflector],
  RolesGuard,
);

module.exports = { RolesGuard };
