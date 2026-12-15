const {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Req,
} = require('@nestjs/common');

const { TeamsService } = require('./teams.service');
const { CreateTeamDto } = require('./dto/create-team.dto');
const { UpdateTeamDto } = require('./dto/update-team.dto');

const { AddTeamMemberDto } = require('./members/dto/add-team-member.dto');
const { UpdateTeamMemberDto } = require('./members/dto/update-team-member.dto');

const { JwtAuthGuard } = require('../auth/jwt-auth.guard');
const { RolesGuard } = require('../auth/roles.guard');
const { Roles } = require('../auth/roles.decorator');

@Controller('teams')
class TeamsController {
  constructor(teamsService) {
    this.teamsService = teamsService;
  }

  // GET /api/teams
  @Get()
  findAll() {
    return this.teamsService.findAll();
  }

  // GET /api/teams/:id
  @Get(':id')
  findOne(id) {
    return this.teamsService.findOne(id);
  }

  // POST /api/teams
  @Post()
 create(body, request) {
  return this.teamsService.create({
    ...body,
    createdById: request.user.userId,
  });
}

  // PATCH /api/teams/:id
  @Patch(':id')
  update(id, body) {
    return this.teamsService.update(id, body);
  }

  // DELETE /api/teams/:id
  @Delete(':id')
  remove(id) {
    return this.teamsService.remove(id);
  }

  // POST /api/teams/:teamId/members
  @Post(':teamId/members')
  addMember(teamId, body) {
    return this.teamsService.addMember(teamId, body);
  }

  // GET /api/teams/:teamId/members
  @Get(':teamId/members')
  findMembers(teamId) {
    return this.teamsService.findMembers(teamId);
  }

  // PATCH /api/teams/:teamId/members/:userId
  @Patch(':teamId/members/:userId')
  updateMemberRole(teamId, userId, body) {
    return this.teamsService.updateMemberRole(
      teamId,
      userId,
      body,
    );
  }

  // DELETE /api/teams/:teamId/members/:userId
  @Delete(':teamId/members/:userId')
  removeMember(teamId, userId) {
    return this.teamsService.removeMember(teamId, userId);
  }
}

// Constructor dependency
Reflect.defineMetadata(
  'design:paramtypes',
  [TeamsService],
  TeamsController,
);

// GET team ID
Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  TeamsController.prototype,
  'findOne',
);

Param('id')(TeamsController.prototype, 'findOne', 0);

Reflect.defineMetadata(
  'design:paramtypes',
  [CreateTeamDto, Object],
  TeamsController.prototype,
  'create',
);

Body()(TeamsController.prototype, 'create', 0);
Req()(TeamsController.prototype, 'create', 1);

// PATCH team parameters
Reflect.defineMetadata(
  'design:paramtypes',
  [String, UpdateTeamDto],
  TeamsController.prototype,
  'update',
);

Param('id')(TeamsController.prototype, 'update', 0);
Body()(TeamsController.prototype, 'update', 1);

// DELETE team ID
Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  TeamsController.prototype,
  'remove',
);

Param('id')(TeamsController.prototype, 'remove', 0);

// POST add team member
Reflect.defineMetadata(
  'design:paramtypes',
  [String, AddTeamMemberDto],
  TeamsController.prototype,
  'addMember',
);

Param('teamId')(TeamsController.prototype, 'addMember', 0);
Body()(TeamsController.prototype, 'addMember', 1);

// GET team members
Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  TeamsController.prototype,
  'findMembers',
);

Param('teamId')(TeamsController.prototype, 'findMembers', 0);

// PATCH update member role
Reflect.defineMetadata(
  'design:paramtypes',
  [String, String, UpdateTeamMemberDto],
  TeamsController.prototype,
  'updateMemberRole',
);

Param('teamId')(TeamsController.prototype, 'updateMemberRole', 0);
Param('userId')(TeamsController.prototype, 'updateMemberRole', 1);
Body()(TeamsController.prototype, 'updateMemberRole', 2);

// DELETE team member
Reflect.defineMetadata(
  'design:paramtypes',
  [String, String],
  TeamsController.prototype,
  'removeMember',
);

Param('teamId')(TeamsController.prototype, 'removeMember', 0);
Param('userId')(TeamsController.prototype, 'removeMember', 1);

// ADMIN and MANAGER permissions for write operations
const managerRoles = Roles('ADMIN', 'MANAGER');

const protectedMethods = [
  'create',
  'update',
  'remove',
  'addMember',
  'updateMemberRole',
  'removeMember',
];

for (const method of protectedMethods) {
  const descriptor = Object.getOwnPropertyDescriptor(
    TeamsController.prototype,
    method,
  );

  managerRoles(
    TeamsController.prototype,
    method,
    descriptor,
  );

  UseGuards(RolesGuard)(
    TeamsController.prototype,
    method,
    descriptor,
  );
}

// JWT authentication required for all Teams endpoints
UseGuards(JwtAuthGuard)(TeamsController);

module.exports = { TeamsController };
