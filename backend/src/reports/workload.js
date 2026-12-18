// Workload calculation, kept separate so it is easy to test.

// When is someone "Heavy" or "Light"? Change in .env if your team differs.
const HEAVY_AT = Number(process.env.WORKLOAD_HEAVY_AT) || 8; // open tasks
const LIGHT_UP_TO = Number(process.env.WORKLOAD_LIGHT_UP_TO) || 2; // open tasks
const HEAVY_OVERDUE_AT = 3; // this many overdue tasks also means Heavy

const PRIORITY_ORDER = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

// Due dates are saved as plain dates, so compare the date part only
function dueKey(dueDate) {
  return dueDate ? new Date(dueDate).toISOString().slice(0, 10) : null;
}

function addDays(key, days) {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function loadLevel(open, overdue) {
  if (open >= HEAVY_AT || overdue >= HEAVY_OVERDUE_AT) return 'HEAVY';
  if (open <= LIGHT_UP_TO) return 'LIGHT';
  return 'BALANCED';
}

// users: [{ id, firstName, lastName, role }]
// openTasks: tasks that are not DONE, with assignee, project, parent info
function buildWorkload(users, openTasks, { today }) {
  const weekEnd = addDays(today, 6);

  const people = users.map((user) => {
    const tasks = openTasks
      .filter((task) => task.assigneeId === user.id)
      .map((task) => {
        const due = dueKey(task.dueDate);
        return {
          id: task.id,
          title: task.title,
          status: task.status,
          priority: task.priority,
          dueDate: due,
          overdue: due !== null && due < today,
          project: task.project ? task.project.name : null,
          // Subtasks open on their parent task's page
          link: task.parentTaskId ? task.parentTaskId : task.id,
          isSubtask: Boolean(task.parentTaskId),
        };
      })
      .sort(
        (a, b) =>
          Number(b.overdue) - Number(a.overdue) ||
          (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') ||
          PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
      );

    const count = (test) => tasks.filter(test).length;
    const open = tasks.length;
    const overdue = count((task) => task.overdue);

    return {
      id: user.id,
      name: `${user.firstName} ${user.lastName}`.trim(),
      role: user.role,
      open,
      todo: count((task) => task.status === 'TODO'),
      inProgress: count((task) => task.status === 'IN_PROGRESS'),
      inReview: count((task) => task.status === 'IN_REVIEW'),
      overdue,
      dueThisWeek: count(
        (task) => task.dueDate !== null && task.dueDate >= today && task.dueDate <= weekEnd,
      ),
      urgent: count((task) => task.priority === 'URGENT' || task.priority === 'HIGH'),
      noDueDate: count((task) => task.dueDate === null),
      level: loadLevel(open, overdue),
      tasks: tasks.slice(0, 15),
      moreTasks: Math.max(0, tasks.length - 15),
    };
  });

  // Heaviest first, then by overdue
  people.sort((a, b) => b.open - a.open || b.overdue - a.overdue || a.name.localeCompare(b.name));

  const userIds = new Set(users.map((user) => user.id));

  return {
    today,
    thresholds: { heavyAt: HEAVY_AT, lightUpTo: LIGHT_UP_TO, heavyOverdueAt: HEAVY_OVERDUE_AT },
    totals: {
      people: people.length,
      open: people.reduce((sum, person) => sum + person.open, 0),
      overdue: people.reduce((sum, person) => sum + person.overdue, 0),
      heavy: people.filter((person) => person.level === 'HEAVY').length,
      light: people.filter((person) => person.level === 'LIGHT').length,
      unassigned: openTasks.filter((task) => !task.assigneeId).length,
    },
    people,
  };
}

module.exports = { buildWorkload, loadLevel, dueKey };
