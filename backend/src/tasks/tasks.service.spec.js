const { TasksService } = require('./tasks.service');

function createService() {
  const prisma = {
    task: { findMany: jest.fn().mockResolvedValue([]) },
    projectMember: {
      findMany: jest
        .fn()
        .mockResolvedValue([{ projectId: 'p1' }, { projectId: 'p2' }]),
    },
  };

  return { service: new TasksService(prisma, {}, {}), prisma };
}

const manager = { userId: 'm1', role: 'MANAGER' };
const employee = { userId: 'e1', role: 'EMPLOYEE' };

describe('TasksService filters', () => {
  it('returns no filters when the query is empty', () => {
    const { service } = createService();
    expect(service.buildTaskFilters({})).toEqual([]);
  });

  it('searches title and description without case sensitivity', () => {
    const { service } = createService();
    const [filter] = service.buildTaskFilters({ search: '  login bug ' });

    expect(filter.OR).toEqual([
      { title: { contains: 'login bug', mode: 'insensitive' } },
      { description: { contains: 'login bug', mode: 'insensitive' } },
    ]);
  });

  it('accepts several statuses and ignores invalid ones', () => {
    const { service } = createService();
    const filters = service.buildTaskFilters({
      status: 'todo,IN_PROGRESS,NOT_A_STATUS',
      priority: 'banana',
    });

    expect(filters).toEqual([{ status: { in: ['TODO', 'IN_PROGRESS'] } }]);
  });

  it('filters unassigned tasks', () => {
    const { service } = createService();
    expect(service.buildTaskFilters({ assigneeId: 'unassigned' })).toEqual([
      { assigneeId: null },
    ]);
  });

  it('excludes completed tasks from the overdue filter', () => {
    const { service } = createService();
    const [filter] = service.buildTaskFilters({ due: 'overdue' });

    expect(filter.status).toEqual({ not: 'DONE' });
    expect(filter.dueDate.lt).toBeInstanceOf(Date);
  });

  it('lets managers filter across all tasks', async () => {
    const { service, prisma } = createService();
    await service.findAll(manager, { priority: 'URGENT' });

    const { where } = prisma.task.findMany.mock.calls[0][0];
    expect(where).toEqual({
      parentTaskId: null,
      AND: [{ priority: { in: ['URGENT'] } }],
    });
  });

  it('keeps employees limited to their own tasks when they filter', async () => {
    const { service, prisma } = createService();
    // An employee tries to see someone else's tasks via the assignee filter
    await service.findAll(employee, { assigneeId: 'someone-else' });

    const { where } = prisma.task.findMany.mock.calls[0][0];
    expect(where.assigneeId).toBe('e1');
    expect(where.projectId).toEqual({ in: ['p1', 'p2'] });
    // The filter is ANDed on top, so it can only narrow the results (to none here)
    expect(where.AND).toEqual([{ assigneeId: 'someone-else' }]);
  });
});
