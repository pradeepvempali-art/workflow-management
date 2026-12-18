const { buildReport, dayKey } = require('./reports.service');

// "Now" is 18 Dec 2026, 12:00 India time
const now = new Date('2026-12-18T06:30:00Z');
const project = { id: 'p1', name: 'Website' };
const ravi = { id: 'u1', firstName: 'Ravi', lastName: 'Kumar' };

function task(overrides) {
  return {
    id: Math.random().toString(36),
    status: 'TODO',
    createdAt: '2026-12-10T05:00:00Z',
    completedAt: null,
    dueDate: null,
    project,
    assignee: ravi,
    ...overrides,
  };
}

const tasks = [
  // Done on time: created 10 Dec, finished 12 Dec, due 15 Dec
  task({ status: 'DONE', completedAt: '2026-12-12T05:00:00Z', dueDate: '2026-12-15T00:00:00Z' }),
  // Done late: due 11 Dec, finished 14 Dec
  task({ status: 'DONE', completedAt: '2026-12-14T05:00:00Z', dueDate: '2026-12-11T00:00:00Z' }),
  // Overdue and still open
  task({ status: 'IN_PROGRESS', dueDate: '2026-12-16T00:00:00Z' }),
  // Open, due in future
  task({ dueDate: '2026-12-25T00:00:00Z' }),
  // Old task created long before the range, still open
  task({ createdAt: '2026-08-01T05:00:00Z', assignee: null }),
];

describe('buildReport', () => {
  const report = buildReport(tasks, { range: 30, now, timeZone: 'Asia/Kolkata' });

  it('groups by India time', () => {
    // 20:00 UTC on 17 Dec is already 18 Dec in India
    expect(dayKey('2026-12-17T20:00:00Z', 'Asia/Kolkata')).toBe('2026-12-18');
  });

  it('counts the summary numbers', () => {
    expect(report.summary).toMatchObject({
      created: 4,
      completed: 2,
      createdAndDone: 50,
      averageDaysToComplete: 3,
      onTimeRate: 50,
      onTimeCount: 1,
      onTimeOutOf: 2,
      overdueNow: 1,
      openNow: 3,
    });
  });

  it('builds one bucket per day for 30 days', () => {
    expect(report.trend).toHaveLength(30);
    expect(report.trend.at(-1).key).toBe('2026-12-18');
    const dec12 = report.trend.find((bucket) => bucket.key === '2026-12-12');
    expect(dec12.completed).toBe(1);
  });

  it('groups by week for 90 days', () => {
    const weekly = buildReport(tasks, { range: 90, now, timeZone: 'Asia/Kolkata' });
    expect(weekly.groupedBy).toBe('week');
    expect(weekly.trend.at(-1).key).toBe('2026-12-14'); // Monday
    // 90 days back is Sun 20 Sep; the report starts on Mon 14 Sep
    expect(weekly.from).toBe('2026-09-14');
    expect(weekly.trend[0].key).toBe('2026-09-14');
  });

  it('summarises projects and people', () => {
    expect(report.projects[0]).toMatchObject({ total: 5, done: 2, open: 3, overdue: 1, progress: 40 });
    expect(report.people[0]).toMatchObject({ name: 'Ravi Kumar', completed: 2, open: 2, overdue: 1, onTimeRate: 50 });
  });
});
