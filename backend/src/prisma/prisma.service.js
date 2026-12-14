
import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient {

  async onModuleInit() {
    await this.$connect();
    console.log('PostgreSQL connected successfully through Prisma');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    console.log('Prisma database connection closed');
  }
}
