const {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const {
  ActivityLogsService,
} = require('../activity-logs/activity-logs.service');
const {
  NotificationsService,
} = require('../notifications/notifications.service');

class TasksService {
  constructor(prismaService, activityLogsService, notificationsService) {
    this.prisma = prismaService;
    this.activityLogsService = activityLogsService;
    this.notificationsService = notificationsService;
  }

  // REUSABLE SAFE USER FIELDS
  getSafeUserSelect() {
    return {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    };
  }

  // CREATE ACTIVITY LOG
  async logActivity(data) {
    return this.activityLogsService.create({
      action: data.action,
      details: data.details,
      projectId: data.projectId,
      taskId: data.taskId || null,
      actorId: data.actorId,
    });
  }

  // TASK ASSIGNMENT NOTIFICATION
  async notifyTaskAssigned(task, actorId) {
    if (!task.assigneeId || task.assigneeId === actorId) {
      return;
    }

    await this.notificationsService.create({
      title: 'New Task Assigned',
      message: `You have been assigned the task: ${task.title}`,
      type: 'TASK_ASSIGNED',
      recipientId: task.assigneeId,
      actorId,
    });
  }

  // TASK UPDATE NOTIFICATION
  async notifyTaskUpdated(task, actorId) {
    if (!task.assigneeId || task.assigneeId === actorId) {
      return;
    }

    await this.notificationsService.create({
      title: 'Task Updated',
      message: `Your assigned task has been updated: ${task.title}`,
      type: 'TASK_UPDATED',
      recipientId: task.assigneeId,
      actorId,
    });
  }

  // ROLE CHECK
  isManager(user) {
    return user && ['ADMIN', 'MANAGER'].includes(user.role);
  }

  // CHECK TASK ACCESS
  async ensureTaskAccess(task, user) {
    if (!user || !user.userId || !user.role) {
      throw new ForbiddenException('User information is missing');
    }

    if (this.isManager(user)) {
      return;
    }

    if (user.role !== 'EMPLOYEE' || task.assigneeId !== user.userId) {
      throw new ForbiddenException('You do not have access to this task');
    }

    const projectMembership = await this.prisma.projectMember.findFirst({
      where: {
        projectId: task.projectId,
        userId: user.userId,
      },
      select: {
        id: true,
      },
    });

    if (!projectMembership) {
      throw new ForbiddenException(
        'You must be a member of this project to access its tasks',
      );
    }
  }

  // MANAGER / ADMIN CHECK
  ensureManager(user) {
    if (!this.isManager(user)) {
      throw new ForbiddenException(
        'Only ADMIN or MANAGER can perform this action',
      );
    }
  }

  // GET PROJECT IDS FOR AN EMPLOYEE
  async getEmployeeProjectIds(user) {
    if (!user || user.role !== 'EMPLOYEE') {
      return null;
    }

    const memberships = await this.prisma.projectMember.findMany({
      where: {
        userId: user.userId,
      },
      select: {
        projectId: true,
      },
    });

    return memberships.map((membership) => membership.projectId);
  }

  // DASHBOARD TASK SUMMARY
  async getDashboardSummary(user) {
    const employeeProjectIds =
      user.role === 'EMPLOYEE' ? await this.getEmployeeProjectIds(user) : null;

    const taskFilter = {
      parentTaskId: null,
      ...(user.role === 'EMPLOYEE'
        ? {
            assigneeId: user.userId,
            projectId: {
              in: employeeProjectIds,
            },
          }
        : {}),
    };

    const now = new Date();

    const [
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      urgentTasks,
      highTasks,
      mediumTasks,
      lowTasks,
      recentTasks,
      overdueTasks,
      overdueTaskCount,
      activeUsers,
      workloadTasks,
    ] = await Promise.all([
      this.prisma.task.count({
        where: taskFilter,
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          status: 'DONE',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          status: 'IN_PROGRESS',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          status: 'TODO',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'URGENT',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'HIGH',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'MEDIUM',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'LOW',
        },
      }),

      this.prisma.task.findMany({
        where: taskFilter,
        take: 5,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
          assignee: {
            select: this.getSafeUserSelect(),
          },
        },
      }),

      this.prisma.task.findMany({
        where: {
          ...taskFilter,
          dueDate: {
            lt: now,
          },
          status: {
            not: 'DONE',
          },
        },
        orderBy: {
          dueDate: 'asc',
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
          assignee: {
            select: this.getSafeUserSelect(),
          },
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          dueDate: {
            lt: now,
          },
          status: {
            not: 'DONE',
          },
        },
      }),

      this.prisma.user.findMany({
        where: {
          isActive: true,
          ...(user.role === 'EMPLOYEE' ? { id: user.userId } : {}),
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          role: true,
        },
        orderBy: {
          firstName: 'asc',
        },
      }),

      this.prisma.task.findMany({
        where: {
          ...taskFilter,
          assigneeId: {
            not: null,
          },
        },
        select: {
          assigneeId: true,
          status: true,
        },
      }),
    ]);

    // TEAM WORKLOAD
    const teamWorkload = activeUsers.map((user) => {
      const userTasks = workloadTasks.filter(
        (task) => task.assigneeId === user.id,
      );

      const completed = userTasks.filter(
        (task) => task.status === 'DONE',
      ).length;

      const inProgress = userTasks.filter(
        (task) => task.status === 'IN_PROGRESS',
      ).length;

      const pending = userTasks.filter((task) => task.status === 'TODO').length;

      return {
        userId: user.id,
        name: `${user.firstName} ${user.lastName}`.trim(),
        role: user.role,
        totalTasks: userTasks.length,
        completedTasks: completed,
        inProgressTasks: inProgress,
        pendingTasks: pending,
        remainingTasks: userTasks.length - completed,
      };
    });

    return {
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      remainingTasks: totalTasks - completedTasks,
      completionPercentage:
        totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100),
      priorityOverview: {
        urgent: urgentTasks,
        high: highTasks,
        medium: mediumTasks,
        low: lowTasks,
      },
      overdueTaskCount,
      overdueTasks,
      teamWorkload,
      recentTasks,
    };
  }
  // GET ALL PARENT TASKS
  async findAll(user) {
    const employeeProjectIds =
      user.role === 'EMPLOYEE' ? await this.getEmployeeProjectIds(user) : null;

    return this.prisma.task.findMany({
      where: {
        parentTaskId: null,
        ...(user.role === 'EMPLOYEE'
          ? {
              assigneeId: user.userId,
              projectId: {
                in: employeeProjectIds,
              },
            }
          : {}),
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
        _count: {
          select: {
            subtasks: true,
            comments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // GET TASK BY ID
  async findOne(id, user) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
        subtasks: true,
        comments: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.ensureTaskAccess(task, user);

    return task;
  }

  // CREATE TASK
  async create(data, user) {
    this.ensureManager(user);

    const project = await this.prisma.project.findUnique({
      where: {
        id: data.projectId,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const creatorId = user.userId;

    const creator = await this.prisma.user.findUnique({
      where: {
        id: creatorId,
      },
    });

    if (!creator || !creator.isActive) {
      throw new BadRequestException('Invalid or inactive creator');
    }

    if (data.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: {
          id: data.assigneeId,
        },
      });

      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Invalid or inactive assignee');
      }
    }

    if (data.parentTaskId) {
      const parentTask = await this.prisma.task.findUnique({
        where: {
          id: data.parentTaskId,
        },
      });

      if (!parentTask || parentTask.projectId !== data.projectId) {
        throw new BadRequestException('Invalid parent task');
      }
    }

    if (
      data.startDate &&
      data.dueDate &&
      new Date(data.dueDate) < new Date(data.startDate)
    ) {
      throw new BadRequestException(
        'Due date cannot be earlier than start date',
      );
    }

    const task = await this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        projectId: data.projectId,
        creatorId,
        assigneeId: data.assigneeId,
        parentTaskId: data.parentTaskId,
        startDate: data.startDate ? new Date(data.startDate) : null,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        completedAt: data.status === 'DONE' ? new Date() : null,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    await this.logActivity({
      action: 'TASK_CREATED',
      details: `Task created: ${task.title}`,
      projectId: task.projectId,
      taskId: task.id,
      actorId: user.userId,
    });

    await this.notifyTaskAssigned(task, user.userId);

    return task;
  }

  // UPDATE TASK
  async update(id, data, user) {
    const currentTask = await this.findOne(id, user);

    if (user.role === 'EMPLOYEE') {
      const allowedFields = ['status', 'description'];

      const forbiddenFields = Object.keys(data).filter(
        (field) => !allowedFields.includes(field),
      );

      if (forbiddenFields.length > 0) {
        throw new ForbiddenException(
          'Employees can update only task status and description',
        );
      }
    }

    const actorId = user.userId;

    const startDate =
      data.startDate !== undefined ? data.startDate : currentTask.startDate;

    const dueDate =
      data.dueDate !== undefined ? data.dueDate : currentTask.dueDate;

    if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) {
      throw new BadRequestException(
        'Due date cannot be earlier than start date',
      );
    }

    if (data.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: {
          id: data.assigneeId,
        },
      });

      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Invalid or inactive assignee');
      }
    }

    if (data.parentTaskId) {
      if (data.parentTaskId === id) {
        throw new BadRequestException('A task cannot be its own parent');
      }

      const parentTask = await this.prisma.task.findUnique({
        where: {
          id: data.parentTaskId,
        },
      });

      if (!parentTask || parentTask.projectId !== currentTask.projectId) {
        throw new BadRequestException('Invalid parent task');
      }
    }

    const updateData = { ...data };

    delete updateData.actorId;

    if (data.startDate !== undefined) {
      updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    }

    if (data.dueDate !== undefined) {
      updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    }

    if (data.status === 'DONE') {
      updateData.completedAt = new Date();
    } else if (data.status) {
      updateData.completedAt = null;
    }

    const updatedTask = await this.prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    const isSubtask = Boolean(currentTask.parentTaskId);

    const statusChanged =
      data.status !== undefined && data.status !== currentTask.status;

    await this.logActivity({
      action: isSubtask
        ? 'SUBTASK_UPDATED'
        : statusChanged
          ? 'TASK_STATUS_CHANGED'
          : 'TASK_UPDATED',

      details: statusChanged
        ? `Task "${updatedTask.title}" status changed from ${currentTask.status} to ${updatedTask.status}`
        : `Task updated: ${updatedTask.title}`,

      projectId: updatedTask.projectId,
      taskId: updatedTask.id,
      actorId,
    });

    // NOTIFY NEW ASSIGNEE
    if (
      data.assigneeId !== undefined &&
      data.assigneeId !== currentTask.assigneeId
    ) {
      await this.notifyTaskAssigned(updatedTask, actorId);
    }

    // NOTIFY EXISTING ASSIGNEE
    else if (
      updatedTask.assigneeId &&
      updatedTask.assigneeId !== actorId &&
      Object.keys(data).some((key) => key !== 'actorId')
    ) {
      await this.notifyTaskUpdated(updatedTask, actorId);
    }

    return updatedTask;
  }

  // DELETE TASK
  async remove(id, user) {
    this.ensureManager(user);

    const task = await this.findOne(id, user);

    await this.logActivity({
      action: task.parentTaskId ? 'SUBTASK_DELETED' : 'TASK_DELETED',

      details: `Task deleted: ${task.title}`,
      projectId: task.projectId,
      taskId: task.id,
      actorId: user.userId,
    });

    return this.prisma.task.delete({
      where: { id },
    });
  }
  // CREATE SUBTASK
  async createSubtask(parentTaskId, data, user) {
    const parentTask = await this.prisma.task.findUnique({
      where: {
        id: parentTaskId,
      },
    });

    if (!parentTask) {
      throw new NotFoundException('Parent task not found');
    }

    if (parentTask.parentTaskId) {
      throw new BadRequestException('Nested subtasks are not allowed');
    }

    await this.ensureTaskAccess(parentTask, user);

    if (
      user.role === 'EMPLOYEE' &&
      data.assigneeId &&
      data.assigneeId !== user.userId
    ) {
      throw new ForbiddenException(
        'Employees can assign subtasks only to themselves',
      );
    }

    const creatorId = user.userId;

    const creator = await this.prisma.user.findUnique({
      where: {
        id: creatorId,
      },
    });

    if (!creator || !creator.isActive) {
      throw new BadRequestException('Invalid or inactive creator');
    }

    if (data.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: {
          id: data.assigneeId,
        },
      });

      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Invalid or inactive assignee');
      }
    }

    if (
      data.startDate &&
      data.dueDate &&
      new Date(data.dueDate) < new Date(data.startDate)
    ) {
      throw new BadRequestException(
        'Due date cannot be earlier than start date',
      );
    }

    const subtask = await this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        projectId: parentTask.projectId,
        creatorId,
        assigneeId: user.role === 'EMPLOYEE' ? user.userId : data.assigneeId,
        parentTaskId,
        startDate: data.startDate ? new Date(data.startDate) : null,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        completedAt: data.status === 'DONE' ? new Date() : null,
      },
      include: {
        assignee: {
          select: this.getSafeUserSelect(),
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    await this.logActivity({
      action: 'SUBTASK_CREATED',
      details: `Subtask created: ${subtask.title}`,
      projectId: subtask.projectId,
      taskId: subtask.id,
      actorId: user.userId,
    });

    return subtask;
  }

  // GET SUBTASKS
  async findSubtasks(parentTaskId, user) {
    const parentTask = await this.prisma.task.findUnique({
      where: {
        id: parentTaskId,
      },
    });

    if (!parentTask) {
      throw new NotFoundException('Parent task not found');
    }

    // ADMIN and MANAGER can view all subtasks
    if (this.isManager(user)) {
      // No additional access check needed.
    } else if (user.role === 'EMPLOYEE') {
      // Employee must have access to the parent task
      await this.ensureTaskAccess(parentTask, user);
    } else {
      throw new ForbiddenException('You do not have access to these subtasks');
    }

    // Return ALL subtasks belonging to this parent task
    return this.prisma.task.findMany({
      where: {
        parentTaskId,
      },
      include: {
        assignee: {
          select: this.getSafeUserSelect(),
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // UPDATE SUBTASK
  async updateSubtask(parentTaskId, subtaskId, data, user) {
    const subtask = await this.prisma.task.findFirst({
      where: {
        id: subtaskId,
        parentTaskId,
      },
    });

    if (!subtask) {
      throw new NotFoundException('Subtask not found');
    }

    await this.ensureTaskAccess(subtask, user);

    const allowedFields = [
      'title',
      'description',
      'status',
      'priority',
      'assigneeId',
      'startDate',
      'dueDate',
    ];

    if (user.role === 'EMPLOYEE') {
      const employeeFields = ['status', 'description'];

      const forbiddenFields = Object.keys(data).filter(
        (field) => !employeeFields.includes(field),
      );

      if (forbiddenFields.length > 0) {
        throw new ForbiddenException(
          'Employees can update only subtask status and description',
        );
      }
    }

    const updateData = {};

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updateData[field] = data[field];
      }
    }

    return this.update(subtaskId, updateData, user);
  }

  // DELETE SUBTASK
  async removeSubtask(parentTaskId, subtaskId, user) {
    this.ensureManager(user);

    const subtask = await this.prisma.task.findFirst({
      where: {
        id: subtaskId,
        parentTaskId,
      },
    });

    if (!subtask) {
      throw new NotFoundException('Subtask not found');
    }

    await this.logActivity({
      action: 'SUBTASK_DELETED',
      details: `Subtask deleted: ${subtask.title}`,
      projectId: subtask.projectId,
      taskId: subtask.id,
      actorId: user.userId,
    });

    return this.prisma.task.delete({
      where: {
        id: subtaskId,
      },
    });
  }
}

Injectable()(TasksService);

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService, ActivityLogsService, NotificationsService],
  TasksService,
);

module.exports = { TasksService };
const {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const {
  ActivityLogsService,
} = require('../activity-logs/activity-logs.service');
const {
  NotificationsService,
} = require('../notifications/notifications.service');

class TasksService {
  constructor(prismaService, activityLogsService, notificationsService) {
    this.prisma = prismaService;
    this.activityLogsService = activityLogsService;
    this.notificationsService = notificationsService;
  }

  // REUSABLE SAFE USER FIELDS
  getSafeUserSelect() {
    return {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    };
  }

  // CREATE ACTIVITY LOG
  async logActivity(data) {
    return this.activityLogsService.create({
      action: data.action,
      details: data.details,
      projectId: data.projectId,
      taskId: data.taskId || null,
      actorId: data.actorId,
    });
  }

  // TASK ASSIGNMENT NOTIFICATION
  async notifyTaskAssigned(task, actorId) {
    if (!task.assigneeId || task.assigneeId === actorId) {
      return;
    }

    await this.notificationsService.create({
      title: 'New Task Assigned',
      message: `You have been assigned the task: ${task.title}`,
      type: 'TASK_ASSIGNED',
      recipientId: task.assigneeId,
      actorId,
    });
  }

  // TASK UPDATE NOTIFICATION
  async notifyTaskUpdated(task, actorId) {
    if (!task.assigneeId || task.assigneeId === actorId) {
      return;
    }

    await this.notificationsService.create({
      title: 'Task Updated',
      message: `Your assigned task has been updated: ${task.title}`,
      type: 'TASK_UPDATED',
      recipientId: task.assigneeId,
      actorId,
    });
  }

  // ROLE CHECK
  isManager(user) {
    return user && ['ADMIN', 'MANAGER'].includes(user.role);
  }

  // CHECK TASK ACCESS
  async ensureTaskAccess(task, user) {
    if (!user || !user.userId || !user.role) {
      throw new ForbiddenException('User information is missing');
    }

    if (this.isManager(user)) {
      return;
    }

    if (user.role !== 'EMPLOYEE' || task.assigneeId !== user.userId) {
      throw new ForbiddenException('You do not have access to this task');
    }

    const projectMembership = await this.prisma.projectMember.findFirst({
      where: {
        projectId: task.projectId,
        userId: user.userId,
      },
      select: {
        id: true,
      },
    });

    if (!projectMembership) {
      throw new ForbiddenException(
        'You must be a member of this project to access its tasks',
      );
    }
  }

  // MANAGER / ADMIN CHECK
  ensureManager(user) {
    if (!this.isManager(user)) {
      throw new ForbiddenException(
        'Only ADMIN or MANAGER can perform this action',
      );
    }
  }

  // GET PROJECT IDS FOR AN EMPLOYEE
  async getEmployeeProjectIds(user) {
    if (!user || user.role !== 'EMPLOYEE') {
      return null;
    }

    const memberships = await this.prisma.projectMember.findMany({
      where: {
        userId: user.userId,
      },
      select: {
        projectId: true,
      },
    });

    return memberships.map((membership) => membership.projectId);
  }

  // DASHBOARD TASK SUMMARY
  async getDashboardSummary(user) {
    const employeeProjectIds =
      user.role === 'EMPLOYEE' ? await this.getEmployeeProjectIds(user) : null;

    const taskFilter = {
      parentTaskId: null,
      ...(user.role === 'EMPLOYEE'
        ? {
            assigneeId: user.userId,
            projectId: {
              in: employeeProjectIds,
            },
          }
        : {}),
    };

    const now = new Date();

    const [
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      urgentTasks,
      highTasks,
      mediumTasks,
      lowTasks,
      recentTasks,
      overdueTasks,
      overdueTaskCount,
      activeUsers,
      workloadTasks,
    ] = await Promise.all([
      this.prisma.task.count({
        where: taskFilter,
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          status: 'DONE',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          status: 'IN_PROGRESS',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          status: 'TODO',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'URGENT',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'HIGH',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'MEDIUM',
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          priority: 'LOW',
        },
      }),

      this.prisma.task.findMany({
        where: taskFilter,
        take: 5,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
          assignee: {
            select: this.getSafeUserSelect(),
          },
        },
      }),

      this.prisma.task.findMany({
        where: {
          ...taskFilter,
          dueDate: {
            lt: now,
          },
          status: {
            not: 'DONE',
          },
        },
        orderBy: {
          dueDate: 'asc',
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
          assignee: {
            select: this.getSafeUserSelect(),
          },
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskFilter,
          dueDate: {
            lt: now,
          },
          status: {
            not: 'DONE',
          },
        },
      }),

      this.prisma.user.findMany({
        where: {
          isActive: true,
          ...(user.role === 'EMPLOYEE' ? { id: user.userId } : {}),
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          role: true,
        },
        orderBy: {
          firstName: 'asc',
        },
      }),

      this.prisma.task.findMany({
        where: {
          ...taskFilter,
          assigneeId: {
            not: null,
          },
        },
        select: {
          assigneeId: true,
          status: true,
        },
      }),
    ]);

    // TEAM WORKLOAD
    const teamWorkload = activeUsers.map((user) => {
      const userTasks = workloadTasks.filter(
        (task) => task.assigneeId === user.id,
      );

      const completed = userTasks.filter(
        (task) => task.status === 'DONE',
      ).length;

      const inProgress = userTasks.filter(
        (task) => task.status === 'IN_PROGRESS',
      ).length;

      const pending = userTasks.filter((task) => task.status === 'TODO').length;

      return {
        userId: user.id,
        name: `${user.firstName} ${user.lastName}`.trim(),
        role: user.role,
        totalTasks: userTasks.length,
        completedTasks: completed,
        inProgressTasks: inProgress,
        pendingTasks: pending,
        remainingTasks: userTasks.length - completed,
      };
    });

    return {
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      remainingTasks: totalTasks - completedTasks,
      completionPercentage:
        totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100),
      priorityOverview: {
        urgent: urgentTasks,
        high: highTasks,
        medium: mediumTasks,
        low: lowTasks,
      },
      overdueTaskCount,
      overdueTasks,
      teamWorkload,
      recentTasks,
    };
  }
  // GET ALL PARENT TASKS
  // BUILD FILTERS FROM QUERY STRING
  // Supported: search, status, priority, projectId, assigneeId, due
  // status and priority accept comma-separated values, e.g. ?status=TODO,IN_PROGRESS
  // due: overdue | today | week | none
  // assigneeId: a user id, or "unassigned"
  buildTaskFilters(query = {}) {
    const filters = [];

    const toList = (value, allowed) =>
      String(value || '')
        .split(',')
        .map((item) => item.trim().toUpperCase())
        .filter((item) => allowed.includes(item));

    const search = typeof query.search === 'string' ? query.search.trim() : '';

    if (search) {
      filters.push({
        OR: [
          { title: { contains: search.slice(0, 100), mode: 'insensitive' } },
          {
            description: {
              contains: search.slice(0, 100),
              mode: 'insensitive',
            },
          },
        ],
      });
    }

    const statuses = toList(query.status, [
      'TODO',
      'IN_PROGRESS',
      'IN_REVIEW',
      'DONE',
    ]);

    if (statuses.length > 0) {
      filters.push({ status: { in: statuses } });
    }

    const priorities = toList(query.priority, [
      'LOW',
      'MEDIUM',
      'HIGH',
      'URGENT',
    ]);

    if (priorities.length > 0) {
      filters.push({ priority: { in: priorities } });
    }

    if (typeof query.projectId === 'string' && query.projectId) {
      filters.push({ projectId: query.projectId });
    }

    if (typeof query.assigneeId === 'string' && query.assigneeId) {
      filters.push({
        assigneeId:
          query.assigneeId === 'unassigned' ? null : query.assigneeId,
      });
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    const startOfNextWeek = new Date(startOfToday);
    startOfNextWeek.setDate(startOfNextWeek.getDate() + 7);

    switch (query.due) {
      case 'overdue':
        filters.push({
          dueDate: { lt: startOfToday },
          status: { not: 'DONE' },
        });
        break;
      case 'today':
        filters.push({ dueDate: { gte: startOfToday, lt: startOfTomorrow } });
        break;
      case 'week':
        filters.push({ dueDate: { gte: startOfToday, lt: startOfNextWeek } });
        break;
      case 'none':
        filters.push({ dueDate: null });
        break;
      default:
        break;
    }

    return filters;
  }

  // GET ALL TASKS (with optional filters)
  async findAll(user, query = {}) {
    const employeeProjectIds =
      user.role === 'EMPLOYEE' ? await this.getEmployeeProjectIds(user) : null;

    const filters = this.buildTaskFilters(query);

    return this.prisma.task.findMany({
      where: {
        parentTaskId: null,
        ...(user.role === 'EMPLOYEE'
          ? {
              assigneeId: user.userId,
              projectId: {
                in: employeeProjectIds,
              },
            }
          : {}),
        // Filters are combined with AND, so they can only narrow
        // the results allowed by the role check above.
        ...(filters.length > 0 ? { AND: filters } : {}),
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
        _count: {
          select: {
            subtasks: true,
            comments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // GET TASK BY ID
  async findOne(id, user) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
        subtasks: true,
        comments: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.ensureTaskAccess(task, user);

    return task;
  }

  // CREATE TASK
  async create(data, user) {
    this.ensureManager(user);

    const project = await this.prisma.project.findUnique({
      where: {
        id: data.projectId,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const creatorId = user.userId;

    const creator = await this.prisma.user.findUnique({
      where: {
        id: creatorId,
      },
    });

    if (!creator || !creator.isActive) {
      throw new BadRequestException('Invalid or inactive creator');
    }

    if (data.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: {
          id: data.assigneeId,
        },
      });

      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Invalid or inactive assignee');
      }
    }

    if (data.parentTaskId) {
      const parentTask = await this.prisma.task.findUnique({
        where: {
          id: data.parentTaskId,
        },
      });

      if (!parentTask || parentTask.projectId !== data.projectId) {
        throw new BadRequestException('Invalid parent task');
      }
    }

    if (
      data.startDate &&
      data.dueDate &&
      new Date(data.dueDate) < new Date(data.startDate)
    ) {
      throw new BadRequestException(
        'Due date cannot be earlier than start date',
      );
    }

    const task = await this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        projectId: data.projectId,
        creatorId,
        assigneeId: data.assigneeId,
        parentTaskId: data.parentTaskId,
        startDate: data.startDate ? new Date(data.startDate) : null,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        completedAt: data.status === 'DONE' ? new Date() : null,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    await this.logActivity({
      action: 'TASK_CREATED',
      details: `Task created: ${task.title}`,
      projectId: task.projectId,
      taskId: task.id,
      actorId: user.userId,
    });

    await this.notifyTaskAssigned(task, user.userId);

    return task;
  }

  // UPDATE TASK
  async update(id, data, user) {
    const currentTask = await this.findOne(id, user);

    if (user.role === 'EMPLOYEE') {
      const allowedFields = ['status', 'description'];

      const forbiddenFields = Object.keys(data).filter(
        (field) => !allowedFields.includes(field),
      );

      if (forbiddenFields.length > 0) {
        throw new ForbiddenException(
          'Employees can update only task status and description',
        );
      }
    }

    const actorId = user.userId;

    const startDate =
      data.startDate !== undefined ? data.startDate : currentTask.startDate;

    const dueDate =
      data.dueDate !== undefined ? data.dueDate : currentTask.dueDate;

    if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) {
      throw new BadRequestException(
        'Due date cannot be earlier than start date',
      );
    }

    if (data.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: {
          id: data.assigneeId,
        },
      });

      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Invalid or inactive assignee');
      }
    }

    if (data.parentTaskId) {
      if (data.parentTaskId === id) {
        throw new BadRequestException('A task cannot be its own parent');
      }

      const parentTask = await this.prisma.task.findUnique({
        where: {
          id: data.parentTaskId,
        },
      });

      if (!parentTask || parentTask.projectId !== currentTask.projectId) {
        throw new BadRequestException('Invalid parent task');
      }
    }

    const updateData = { ...data };

    delete updateData.actorId;

    if (data.startDate !== undefined) {
      updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    }

    if (data.dueDate !== undefined) {
      updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    }

    if (data.status === 'DONE') {
      updateData.completedAt = new Date();
    } else if (data.status) {
      updateData.completedAt = null;
    }

    const updatedTask = await this.prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
        assignee: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    const isSubtask = Boolean(currentTask.parentTaskId);

    const statusChanged =
      data.status !== undefined && data.status !== currentTask.status;

    await this.logActivity({
      action: isSubtask
        ? 'SUBTASK_UPDATED'
        : statusChanged
          ? 'TASK_STATUS_CHANGED'
          : 'TASK_UPDATED',

      details: statusChanged
        ? `Task "${updatedTask.title}" status changed from ${currentTask.status} to ${updatedTask.status}`
        : `Task updated: ${updatedTask.title}`,

      projectId: updatedTask.projectId,
      taskId: updatedTask.id,
      actorId,
    });

    // NOTIFY NEW ASSIGNEE
    if (
      data.assigneeId !== undefined &&
      data.assigneeId !== currentTask.assigneeId
    ) {
      await this.notifyTaskAssigned(updatedTask, actorId);
    }

    // NOTIFY EXISTING ASSIGNEE
    else if (
      updatedTask.assigneeId &&
      updatedTask.assigneeId !== actorId &&
      Object.keys(data).some((key) => key !== 'actorId')
    ) {
      await this.notifyTaskUpdated(updatedTask, actorId);
    }

    return updatedTask;
  }

  // DELETE TASK
  async remove(id, user) {
    this.ensureManager(user);

    const task = await this.findOne(id, user);

    await this.logActivity({
      action: task.parentTaskId ? 'SUBTASK_DELETED' : 'TASK_DELETED',

      details: `Task deleted: ${task.title}`,
      projectId: task.projectId,
      taskId: task.id,
      actorId: user.userId,
    });

    return this.prisma.task.delete({
      where: { id },
    });
  }
  // CREATE SUBTASK
  async createSubtask(parentTaskId, data, user) {
    const parentTask = await this.prisma.task.findUnique({
      where: {
        id: parentTaskId,
      },
    });

    if (!parentTask) {
      throw new NotFoundException('Parent task not found');
    }

    if (parentTask.parentTaskId) {
      throw new BadRequestException('Nested subtasks are not allowed');
    }

    await this.ensureTaskAccess(parentTask, user);

    if (
      user.role === 'EMPLOYEE' &&
      data.assigneeId &&
      data.assigneeId !== user.userId
    ) {
      throw new ForbiddenException(
        'Employees can assign subtasks only to themselves',
      );
    }

    const creatorId = user.userId;

    const creator = await this.prisma.user.findUnique({
      where: {
        id: creatorId,
      },
    });

    if (!creator || !creator.isActive) {
      throw new BadRequestException('Invalid or inactive creator');
    }

    if (data.assigneeId) {
      const assignee = await this.prisma.user.findUnique({
        where: {
          id: data.assigneeId,
        },
      });

      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Invalid or inactive assignee');
      }
    }

    if (
      data.startDate &&
      data.dueDate &&
      new Date(data.dueDate) < new Date(data.startDate)
    ) {
      throw new BadRequestException(
        'Due date cannot be earlier than start date',
      );
    }

    const subtask = await this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        projectId: parentTask.projectId,
        creatorId,
        assigneeId: user.role === 'EMPLOYEE' ? user.userId : data.assigneeId,
        parentTaskId,
        startDate: data.startDate ? new Date(data.startDate) : null,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        completedAt: data.status === 'DONE' ? new Date() : null,
      },
      include: {
        assignee: {
          select: this.getSafeUserSelect(),
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
      },
    });

    await this.logActivity({
      action: 'SUBTASK_CREATED',
      details: `Subtask created: ${subtask.title}`,
      projectId: subtask.projectId,
      taskId: subtask.id,
      actorId: user.userId,
    });

    return subtask;
  }

  // GET SUBTASKS
  async findSubtasks(parentTaskId, user) {
    const parentTask = await this.prisma.task.findUnique({
      where: {
        id: parentTaskId,
      },
    });

    if (!parentTask) {
      throw new NotFoundException('Parent task not found');
    }

    // ADMIN and MANAGER can view all subtasks
    if (this.isManager(user)) {
      // No additional access check needed.
    } else if (user.role === 'EMPLOYEE') {
      // Employee must have access to the parent task
      await this.ensureTaskAccess(parentTask, user);
    } else {
      throw new ForbiddenException('You do not have access to these subtasks');
    }

    // Return ALL subtasks belonging to this parent task
    return this.prisma.task.findMany({
      where: {
        parentTaskId,
      },
      include: {
        assignee: {
          select: this.getSafeUserSelect(),
        },
        creator: {
          select: this.getSafeUserSelect(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // UPDATE SUBTASK
  async updateSubtask(parentTaskId, subtaskId, data, user) {
    const subtask = await this.prisma.task.findFirst({
      where: {
        id: subtaskId,
        parentTaskId,
      },
    });

    if (!subtask) {
      throw new NotFoundException('Subtask not found');
    }

    await this.ensureTaskAccess(subtask, user);

    const allowedFields = [
      'title',
      'description',
      'status',
      'priority',
      'assigneeId',
      'startDate',
      'dueDate',
    ];

    if (user.role === 'EMPLOYEE') {
      const employeeFields = ['status', 'description'];

      const forbiddenFields = Object.keys(data).filter(
        (field) => !employeeFields.includes(field),
      );

      if (forbiddenFields.length > 0) {
        throw new ForbiddenException(
          'Employees can update only subtask status and description',
        );
      }
    }

    const updateData = {};

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updateData[field] = data[field];
      }
    }

    return this.update(subtaskId, updateData, user);
  }

  // DELETE SUBTASK
  async removeSubtask(parentTaskId, subtaskId, user) {
    this.ensureManager(user);

    const subtask = await this.prisma.task.findFirst({
      where: {
        id: subtaskId,
        parentTaskId,
      },
    });

    if (!subtask) {
      throw new NotFoundException('Subtask not found');
    }

    await this.logActivity({
      action: 'SUBTASK_DELETED',
      details: `Subtask deleted: ${subtask.title}`,
      projectId: subtask.projectId,
      taskId: subtask.id,
      actorId: user.userId,
    });

    return this.prisma.task.delete({
      where: {
        id: subtaskId,
      },
    });
  }
}

Injectable()(TasksService);

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService, ActivityLogsService, NotificationsService],
  TasksService,
);

module.exports = { TasksService };
