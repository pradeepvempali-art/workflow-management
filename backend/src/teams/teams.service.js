const {
  Injectable,
  NotFoundException,
  ConflictException,
} = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');

@Injectable()
class TeamsService {
  constructor(prismaService) {
    this.prisma = prismaService;
  }

  // 1. Get all teams
  async findAll() {
    return this.prisma.team.findMany({
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: {
          select: {
            members: true,
            projects: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // 2. Get team by ID
  async findOne(id) {
    const team = await this.prisma.team.findUnique({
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
            projects: true,
          },
        },
      },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    return team;
  }

  // 3. Create a new team
  async create(createTeamDto) {
    const { name, description, createdById } = createTeamDto;

    // Check whether creator exists and is active
    const creator = await this.prisma.user.findFirst({
      where: {
        id: createdById,
        isActive: true,
      },
    });

    if (!creator) {
      throw new NotFoundException('Team creator not found or inactive');
    }

    // Create team in PostgreSQL
    return this.prisma.team.create({
      data: {
        name,
        description,
        createdById,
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
      },
    });
  }

  // 4. Update an existing team
  async update(id, updateTeamDto) {
    const { name, description } = updateTeamDto;

    // Check whether team exists
    const existingTeam = await this.prisma.team.findUnique({
      where: { id },
    });

    if (!existingTeam) {
      throw new NotFoundException('Team not found');
    }

    // Update team
    return this.prisma.team.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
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
      },
    });
  }

  // 5. Delete a team
  async remove(id) {
    const existingTeam = await this.prisma.team.findUnique({
      where: { id },
    });

    if (!existingTeam) {
      throw new NotFoundException('Team not found');
    }

    return this.prisma.team.delete({
      where: { id },
    });
  }


  // 6. Add a member to a team
  async addMember(teamId, addTeamMemberDto) {
    const { userId, role } = addTeamMemberDto;

    // Check whether team exists
    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    // Check whether user exists and is active
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        isActive: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found or inactive');
    }

    // Check duplicate membership
    const existingMember = await this.prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });

    if (existingMember) {
      throw new ConflictException('User is already a team member');
    }

    // Create team membership
    return this.prisma.teamMember.create({
      data: {
        teamId,
        userId,
        role: role || 'MEMBER',
      },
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
    });
  }


  // 7. Get all members of a team
  async findMembers(teamId) {
    // Check whether team exists
    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    // Get all team members
    return this.prisma.teamMember.findMany({
      where: {
        teamId,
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
      orderBy: {
        joinedAt: 'desc',
      },
    });
  }


  // 8. Update team member role
  async updateMemberRole(teamId, userId, updateTeamMemberDto) {
    const { role } = updateTeamMemberDto;

    // Check whether membership exists
    const existingMember = await this.prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });

    if (!existingMember) {
      throw new NotFoundException('Team member not found');
    }

    // Update member role
    return this.prisma.teamMember.update({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
      data: {
        role,
      },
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
    });
  }


  // 9. Remove a member from a team
  async removeMember(teamId, userId) {
    // Check whether membership exists
    const existingMember = await this.prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });

    if (!existingMember) {
      throw new NotFoundException('Team member not found');
    }

    // Delete team membership
    return this.prisma.teamMember.delete({
      where: {
        teamId_userId: {
          teamId,
          userId,
        },
      },
    });
  }



}

// Register PrismaService dependency
Reflect.defineMetadata(
  'design:paramtypes',
  [PrismaService],
  TeamsService,
);

module.exports = { TeamsService };
