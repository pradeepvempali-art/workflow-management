
import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { TeamsModule } from './teams/teams.module';
import { ProjectsModule } from './projects/projects.module';
import { TasksModule } from './tasks/tasks.module';
import { AttachmentsModule } from './attachments/attachments.module';
const { AuthModule } = require('./auth/auth.module');


const { ActivityLogsModule } = require('./activity-logs/activity-logs.module');
const { CommentsModule } = require('./comments/comments.module');
const { NotificationsModule } = require('./notifications/notifications.module');

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    PrismaModule,
    UsersModule,
    TeamsModule,
    ProjectsModule,
    TasksModule,
    CommentsModule,
    ActivityLogsModule,
      NotificationsModule,
      AuthModule,
      AttachmentsModule

  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
