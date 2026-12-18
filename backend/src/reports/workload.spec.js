const { buildWorkload, loadLevel } = require('./workload');

const today = '2026-12-18';
const ravi = { id: 'u1', firstName: 'Ravi', lastName: 'Kumar', role: 'EMPLOYEE' };
const priya = { id: 'u2', firstName: 'Priya', lastName: 'Sharma', role: 'EMPLOYEE' };

function task(overrides) {
  return {
    id: Math.random().toString(36).slice(2),
    title: 'Task',
    status: 'TODO',
    priority: 'MEDIUM',
    dueDate: null,
    assigneeId: 'u1',
    parentTaskId: null,
    project: { name: 'Website' },
    ...overrides,
  };
}

describe('loadLevel', () => {
  it('uses open and overdue counts', () => {
    expect(loadLevel(0, 0)).toBe('LIGHT');
    expect(loadLevel(2, 0)).toBe('LIGHT');
    expect(loadLevel(5, 0)).toBe('BALANCED');
    expect(loadLevel(8, 0)).toBe('HEAVY');
    expect(loadLevel(4, 3)).toBe('HEAVY');
  });
});

describe('buildWorkload', () => {
  const tasks = [
    task({ title: 'Late', dueDate: '2026-12-15T00:00:00.000Z', status: 'IN_PROGRESS', priority: 'URGENT' }),
    task({ title: 'Due Monday', dueDate: '2026-12-21T00:00:00.000Z' }),
    task({ title: 'Next month', dueDate: '2027-01-20T00:00:00.000Z', status: 'IN_REVIEW' }),
    task({ title: 'Subtask', parentTaskId: 'parent1', priority: 'HIGH' }),
    task({ assigneeId: null }),
  ];
  const result = buildWorkload([priya, ravi], tasks, { today });
  const raviRow = result.people.find((person) => person.id === 'u1');

  it('counts open work per person', () => {
    expect(raviRow).toMatchObject({
      open: 4,
      todo: 2,
      inProgress: 1,
      inReview: 1,
      overdue: 1,
      dueThisWeek: 1,
      urgent: 2,
      noDueDate: 1,
      level: 'BALANCED',
    });
  });

  it('lists overdue tasks first and links subtasks to their parent', () => {
    expect(raviRow.tasks[0].title).toBe('Late');
    expect(raviRow.tasks[0].overdue).toBe(true);
    expect(raviRow.tasks.find((item) => item.isSubtask).link).toBe('parent1');
  });

  it('puts the busiest person first and counts totals', () => {
    expect(result.people[0].id).toBe('u1');
    expect(result.people[1]).toMatchObject({ name: 'Priya Sharma', open: 0, level: 'LIGHT' });
    expect(result.totals).toMatchObject({ people: 2, open: 4, overdue: 1, heavy: 0, light: 1, unassigned: 1 });
  });
});
