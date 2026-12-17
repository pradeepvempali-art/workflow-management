
const {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const { NotificationsService } = require('../notifications/notifications.service');

class ProjectsService {
  constructor(prisma, notificationsService) {
    this.prisma = prisma;
    this.notificationsService = notificationsService;
  }

  // CHECK PROJECT ACCESS
  async ensureProjectAccess(projectId, user) {
    if (!user || !user.userId || !user.role) {
      throw new ForbiddenException('User information is missing');
    }

    // ADMIN and MANAGER can access all projects
    if (['ADMIN', 'MANAGER'].includes(user.role)) {
      return;
    }

    // EMPLOYEE can access only projects where they are a member
    if (user.role === 'EMPLOYEE') {
      const membership = await this.prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: user.userId,
          },
        },
      });

      if (!membership) {
        throw new ForbiddenException(
          'You do not have access to this project',
        );
      }

      return;
    }

    throw new ForbiddenException('You do not have access to this project');
  }

  // GET ALL PROJECTS
  async findAll(user) {
    if (!user || !user.userId || !user.role) {
      throw new ForbiddenException('User information is missing');
    }

    const where =
      user.role === 'EMPLOYEE'
        ? {
            members: {
              some: {
                userId: user.userId,
              },
            },
          }
        : {};

    if (!['ADMIN', 'MANAGER', 'EMPLOYEE'].includes(user.role)) {
      throw new ForbiddenException('You do not have access to projects');
    }

    return this.prisma.project.findMany({
      where,
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            members: true,
            tasks: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // GET SINGLE PROJECT
  async findOne(id, user) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
                isActive: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
            tasks: true,
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(
        `Project with ID ${id} not found`,
      );
    }

    await this.ensureProjectAccess(id, user);

    return project;
  }

  // CREATE PROJECT
 
async create(dto, user) {
  if (!user || !user.userId) {
    throw new ForbiddenException('Authenticated user not found');
  }

  const creator = await this.prisma.user.findUnique({
    where: { id: user.userId },
  });

  if (!creator || !creator.isActive) {
    throw new BadRequestException(
      'Project creator does not exist or is inactive',
    );
  }

  if (
    dto.startDate &&
    dto.dueDate &&
    new Date(dto.dueDate) < new Date(dto.startDate)
  ) {
    throw new BadRequestException(
      'Due date cannot be earlier than start date',
    );
  }

  // Get active members of the assigned team
  let teamMembers = [];

  if (dto.teamId) {
    const team = await this.prisma.team.findUnique({
      where: { id: dto.teamId },
      include: {
        members: {
          where: {
            user: { isActive: true },
          },
          select: {
            userId: true,
          },
        },
      },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    teamMembers = team.members.map((member) => member.userId);
  }

  // Include the project creator, even if they are not in the team
  const memberIds = [...new Set([
    user.userId,
    ...teamMembers,
  ])];

  // Create project and memberships together
  return this.prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        name: dto.name,
        description: dto.description,
        status: dto.status,
        startDate: dto.startDate
          ? new Date(dto.startDate)
          : undefined,
        dueDate: dto.dueDate
          ? new Date(dto.dueDate)
          : undefined,
        teamId: dto.teamId || null,
        createdById: user.userId,
      },
    });

    await tx.projectMember.createMany({
      data: memberIds.map((userId) => ({
        projectId: project.id,
        userId,
        role:
          userId === user.userId
            ? 'OWNER'
            : 'MEMBER',
      })),
      skipDuplicates: true,
    });

    return tx.project.findUnique({
      where: { id: project.id },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
            tasks: true,
          },
        },
      },
    });
  });
}


  // UPDATE PROJECT
  async update(id, dto, user) {
    if (!user || !user.userId) {
      throw new ForbiddenException('Authenticated user not found');
    }

    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (dto.teamId) {
      const team = await this.prisma.team.findUnique({
        where: { id: dto.teamId },
      });

      if (!team) {
        throw new NotFoundException('Team not found');
      }
    }

    const startDate =
      dto.startDate !== undefined
        ? dto.startDate
        : project.startDate;

    const dueDate =
      dto.dueDate !== undefined
        ? dto.dueDate
        : project.dueDate;

    if (
      startDate &&
      dueDate &&
      new Date(dueDate) < new Date(startDate)
    ) {
      throw new BadRequestException(
        'Due date cannot be earlier than start date',
      );
    }

    // Remove fields that must not come from the client
    const updateData = { ...dto };
    delete updateData.actorId;
    delete updateData.createdById;

    const updatedProject = await this.prisma.project.update({
      where: { id },
      data: {
        ...updateData,
        startDate:
          dto.startDate !== undefined
            ? dto.startDate
              ? new Date(dto.startDate)
              : null
            : undefined,
        dueDate:
          dto.dueDate !== undefined
            ? dto.dueDate
              ? new Date(dto.dueDate)
              : null
            : undefined,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        team: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // GET ALL PROJECT MEMBERS EXCEPT THE AUTHENTICATED ACTOR
    const actorId = user.userId;

    const members = await this.prisma.projectMember.findMany({
      where: {
        projectId: id,
        userId: {
          not: actorId,
        },
      },
    });

    // SEND PROJECT UPDATED NOTIFICATIONS
    await Promise.all(
      members.map((member) =>
        this.notificationsService.create({
          title: 'Project Updated',
          message: `The project "${updatedProject.name}" has been updated.`,
          type: 'PROJECT_UPDATED',
          recipientId: member.userId,
          actorId,
        }),
      ),
    );

    return updatedProject;
  }

  // DELETE PROJECT
  async remove(id) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.prisma.project.delete({
      where: { id },
    });

    return {
      message: 'Project deleted successfully',
    };
  }

  // ADD PROJECT MEMBER
  async addMember(projectId, dto) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
    });

    if (!user || !user.isActive) {
      throw new NotFoundException('Active user not found');
    }

    const existingMember =
      await this.prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: dto.userId,
          },
        },
      });

    if (existingMember) {
      throw new ConflictException(
        'User is already a member of this project',
      );
    }

    return this.prisma.projectMember.create({
      data: {
        projectId,
        userId: dto.userId,
        role: dto.role || 'MEMBER',
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });
  }

  // GET PROJECT MEMBERS
  async findMembers(projectId, user) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    await this.ensureProjectAccess(projectId, user);

    return this.prisma.projectMember.findMany({
      where: { projectId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
      orderBy: {
        joinedAt: 'asc',
      },
    });
  }

  // UPDATE PROJECT MEMBER ROLE
  async updateMemberRole(projectId, userId, dto) {
    const membership =
      await this.prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId,
          },
        },
      });

    if (!membership) {
      throw new NotFoundException(
        'Project membership not found',
      );
    }

    return this.prisma.projectMember.update({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
      data: {
        role: dto.role,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });
  }

  // REMOVE PROJECT MEMBER
  async removeMember(projectId, userId) {
    const membership =
      await this.prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId,
          },
        },
      });

    if (!membership) {
      throw new NotFoundException(
        'Project membership not found',
      );
    }

    await this.prisma.projectMember.delete({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });

    return {
      message: 'Project member removed successfully',
    };
  }
}

Injectable()(ProjectsService);

Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService, NotificationsService],
  ProjectsService,
);

module.exports = { ProjectsService };
