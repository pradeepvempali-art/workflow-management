
const {
  Injectable,
  UnauthorizedException,
} = require('@nestjs/common');

const { JwtService } = require('@nestjs/jwt');
const { PrismaService } = require('../prisma/prisma.service');
const bcrypt = require('bcryptjs');

@Injectable()
class AuthService {
  constructor(prismaService, jwtService) {
    this.prisma = prismaService;
    this.jwtService = jwtService;
  }

  // Login user
  async login(email, password) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Login successful',
      accessToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      },
    };
  }

  // Get currently logged-in user
  async getProfile(userId) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    return user;
  }
}

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService, JwtService],
  AuthService,
);

module.exports = { AuthService };
