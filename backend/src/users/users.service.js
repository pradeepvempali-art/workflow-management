
const {
  Injectable,
  ConflictException,
  NotFoundException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const bcrypt = require('bcryptjs');

@Injectable()
class UsersService {
  constructor(prismaService) {
    this.prisma = prismaService;
  }

  // 1. Get all active users
  async findAll() {
    return this.prisma.user.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  // 2. Get active user by ID
  async findOne(id) {
    const user = await this.prisma.user.findFirst({
      where: {
        id,
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // 3. Create a new user
  async create(createUserDto) {
    const { firstName, lastName, email, password, role } = createUserDto;

    // Check whether email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 12);

    // Save user in PostgreSQL
    return this.prisma.user.create({
      data: {
        firstName,
        lastName,
        email,
        passwordHash,
        role: role || 'EMPLOYEE',
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  // 4. Update an existing user
  async update(id, updateUserDto) {
    const { firstName, lastName, email, role, isActive } = updateUserDto;

    // Check whether user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    // Check duplicate email if email is being changed
    if (email !== undefined && email !== existingUser.email) {
      const emailExists = await this.prisma.user.findUnique({
        where: { email },
      });

      if (emailExists) {
        throw new ConflictException('Email already registered');
      }
    }

    // Update user
    return this.prisma.user.update({
      where: { id },
      data: {
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(email !== undefined && { email }),
        ...(role !== undefined && { role }),
        ...(isActive !== undefined && { isActive }),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // 5. Soft delete a user
  async remove(id) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        isActive: false,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });
  }
}

// Register PrismaService dependency
Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService],
  UsersService,
);

module.exports = { UsersService };
