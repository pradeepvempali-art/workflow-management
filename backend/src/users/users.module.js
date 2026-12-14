
const { Module } = require('@nestjs/common');

const { UsersController } = require('./users.controller');
const { UsersService } = require('./users.service');
const { PrismaModule } = require('../prisma/prisma.module');
const { AuthModule } = require('../auth/auth.module');

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],
  controllers: [UsersController],
  providers: [UsersService],
})
class UsersModule {}

module.exports = { UsersModule };
