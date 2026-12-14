
const { Module } = require('@nestjs/common');

const { TeamsController } = require('./teams.controller');
const { TeamsService } = require('./teams.service');
const { PrismaModule } = require('../prisma/prisma.module');
const { AuthModule } = require('../auth/auth.module');

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],
  controllers: [TeamsController],
  providers: [TeamsService],
})
class TeamsModule {}

module.exports = { TeamsModule };
