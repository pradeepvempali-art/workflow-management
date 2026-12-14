
require('reflect-metadata');

const {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  Req,
  UseGuards,
} = require('@nestjs/common');

const { ProjectsService } = require('./projects.service');

const { CreateProjectDto } = require('./dto/create-project.dto');
const { UpdateProjectDto } = require('./dto/update-project.dto');

const {
  AddProjectMemberDto,
} = require('./members/dto/add-project-member.dto');

const {
  UpdateProjectMemberDto,
} = require('./members/dto/update-project-member.dto');

const { JwtAuthGuard } = require('../auth/jwt-auth.guard');
const { RolesGuard } = require('../auth/roles.guard');
const { Roles } = require('../auth/roles.decorator');

class ProjectsController {
  constructor(projectsService) {
    this.projectsService = projectsService;
  }

  // GET /api/projects
  findAll(request) {
    return this.projectsService.findAll(request.user);
  }

  // GET /api/projects/:id
  findOne(id, request) {
    return this.projectsService.findOne(id, request.user);
  }

  // POST /api/projects
  create(body, request) {
    return this.projectsService.create(body, request.user);
  }

  // PATCH /api/projects/:id
  update(id, body, request) {
    return this.projectsService.update(id, body, request.user);
  }

  // DELETE /api/projects/:id
  remove(id) {
    return this.projectsService.remove(id);
  }

  // POST /api/projects/:projectId/members
  addMember(projectId, body) {
    return this.projectsService.addMember(projectId, body);
  }

  // GET /api/projects/:projectId/members
  findMembers(projectId, request) {
    return this.projectsService.findMembers(projectId, request.user);
  }

  // PATCH /api/projects/:projectId/members/:userId
  updateMemberRole(projectId, userId, body) {
    return this.projectsService.updateMemberRole(
      projectId,
      userId,
      body,
    );
  }

  // DELETE /api/projects/:projectId/members/:userId
  removeMember(projectId, userId) {
    return this.projectsService.removeMember(projectId, userId);
  }
}

Controller('projects')(ProjectsController);

// Constructor dependency injection
Reflect.defineMetadata(
  'design:paramtypes',
  [ProjectsService],
  ProjectsController,
);

// GET all projects
Reflect.defineMetadata(
  'design:paramtypes',
  [Object],
  ProjectsController.prototype,
  'findAll',
);

Get()(ProjectsController.prototype, 'findAll',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'findAll'));
Req()(ProjectsController.prototype, 'findAll', 0);

// GET project by ID
Reflect.defineMetadata(
  'design:paramtypes',
  [String, Object],
  ProjectsController.prototype,
  'findOne',
);

Get(':id')(ProjectsController.prototype, 'findOne',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'findOne'));
Param('id')(ProjectsController.prototype, 'findOne', 0);
Req()(ProjectsController.prototype, 'findOne', 1);

// POST create project
Reflect.defineMetadata(
  'design:paramtypes',
  [CreateProjectDto, Object],
  ProjectsController.prototype,
  'create',
);

Post()(ProjectsController.prototype, 'create',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'create'));
Body()(ProjectsController.prototype, 'create', 0);
Req()(ProjectsController.prototype, 'create', 1);

// PATCH update project
Reflect.defineMetadata(
  'design:paramtypes',
  [String, UpdateProjectDto, Object],
  ProjectsController.prototype,
  'update',
);

Patch(':id')(ProjectsController.prototype, 'update',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'update'));
Param('id')(ProjectsController.prototype, 'update', 0);
Body()(ProjectsController.prototype, 'update', 1);
Req()(ProjectsController.prototype, 'update', 2);

// DELETE project
Reflect.defineMetadata(
  'design:paramtypes',
  [String],
  ProjectsController.prototype,
  'remove',
);

Delete(':id')(ProjectsController.prototype, 'remove',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'remove'));
Param('id')(ProjectsController.prototype, 'remove', 0);

// POST add project member
Reflect.defineMetadata(
  'design:paramtypes',
  [String, AddProjectMemberDto],
  ProjectsController.prototype,
  'addMember',
);

Post(':projectId/members')(ProjectsController.prototype, 'addMember',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'addMember'));
Param('projectId')(ProjectsController.prototype, 'addMember', 0);
Body()(ProjectsController.prototype, 'addMember', 1);

// GET project members
Reflect.defineMetadata(
  'design:paramtypes',
  [String, Object],
  ProjectsController.prototype,
  'findMembers',
);

Get(':projectId/members')(ProjectsController.prototype, 'findMembers',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'findMembers'));
Param('projectId')(ProjectsController.prototype, 'findMembers', 0);
Req()(ProjectsController.prototype, 'findMembers', 1);

// PATCH project member role
Reflect.defineMetadata(
  'design:paramtypes',
  [String, String, UpdateProjectMemberDto],
  ProjectsController.prototype,
  'updateMemberRole',
);

Patch(':projectId/members/:userId')(ProjectsController.prototype, 'updateMemberRole',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'updateMemberRole'));
Param('projectId')(ProjectsController.prototype, 'updateMemberRole', 0);
Param('userId')(ProjectsController.prototype, 'updateMemberRole', 1);
Body()(ProjectsController.prototype, 'updateMemberRole', 2);

// DELETE project member
Reflect.defineMetadata(
  'design:paramtypes',
  [String, String],
  ProjectsController.prototype,
  'removeMember',
);

Delete(':projectId/members/:userId')(ProjectsController.prototype, 'removeMember',
  Object.getOwnPropertyDescriptor(ProjectsController.prototype, 'removeMember'));
Param('projectId')(ProjectsController.prototype, 'removeMember', 0);
Param('userId')(ProjectsController.prototype, 'removeMember', 1);

// ADMIN and MANAGER permissions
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
    ProjectsController.prototype,
    method,
  );

  managerRoles(ProjectsController.prototype, method, descriptor);

  UseGuards(RolesGuard)(
    ProjectsController.prototype,
    method,
    descriptor,
  );
}

// JWT authentication for every project endpoint
UseGuards(JwtAuthGuard)(ProjectsController);

module.exports = { ProjectsController };
