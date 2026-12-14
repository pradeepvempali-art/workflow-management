
const { Injectable, NotFoundException } = require('@nestjs/common');
const { PrismaService } = require('../prisma/prisma.service');

class ActivityLogsService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async create(data) {
    return this.prisma.activityLog.create({
      data: {
        action: data.action,
        details: data.details,
        projectId: data.projectId,
        taskId: data.taskId,
        actorId: data.actorId,
      },
      include: {
        actor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }

  async findByProject(projectId) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return this.prisma.activityLog.findMany({
      where: { projectId },
      include: {
        actor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByTask(taskId) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return this.prisma.activityLog.findMany({
      where: { taskId },
      include: {
        actor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

Injectable()(ActivityLogsService);

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService],
  ActivityLogsService,
);

module.exports = { ActivityLogsService };
