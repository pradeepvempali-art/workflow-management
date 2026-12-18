const { Injectable, ForbiddenException } = require('@nestjs/common');

const { PrismaService } = require('../prisma/prisma.service');
const { buildWorkload } = require('./workload');

// Dates are grouped by this time zone, so a task finished at 11 PM in
// India counts on the right day. Change with REPORT_TIME_ZONE in .env
const TIME_ZONE = process.env.REPORT_TIME_ZONE || 'Asia/Kolkata';
const ALLOWED_RANGES = [7, 30, 90];
const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------- DATE HELPERS ----------------

// "2026-12-18" for a moment, in the report time zone
function dayKey(date, timeZone = TIME_ZONE) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date));
}

function keyToUtc(key) {
  const [year, month, day] = key.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function utcToKey(time) {
  return new Date(time).toISOString().slice(0, 10);
}

function addDays(key, days) {
  return utcToKey(keyToUtc(key) + days * DAY_MS);
}

// Monday of the week that contains this day
function weekStart(key) {
  const dayOfWeek = new Date(keyToUtc(key)).getUTCDay(); // 0 = Sunday
  return addDays(key, -((dayOfWeek + 6) % 7));
}

function shortLabel(key) {
  return new Date(keyToUtc(key)).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function percent(part, whole) {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

// ---------------- REPORT CALCULATION ----------------

// Pure function: takes tasks, returns the report. Easy to test.
function buildReport(tasks, { range = 30, now = new Date(), timeZone = TIME_ZONE } = {}) {
  const todayKey = dayKey(now, timeZone);
  const byWeek = range > 30;
  // Weekly reports start on a Monday, so the first week is complete
  const startKey = byWeek
    ? weekStart(addDays(todayKey, -(range - 1)))
    : addDays(todayKey, -(range - 1));

  const rows = tasks.map((task) => ({
    ...task,
    createdKey: dayKey(task.createdAt, timeZone),
    completedKey:
      task.status === 'DONE' && task.completedAt
        ? dayKey(task.completedAt, timeZone)
        : null,
    dueKey: task.dueDate ? dayKey(task.dueDate, timeZone) : null,
  }));

  const isOverdue = (task) =>
    task.status !== 'DONE' && task.dueKey !== null && task.dueKey < todayKey;
  const createdInRange = rows.filter((task) => task.createdKey >= startKey);
  const completedInRange = rows.filter(
    (task) => task.completedKey !== null && task.completedKey >= startKey,
  );
  const completedWithDueDate = completedInRange.filter((task) => task.dueKey);
  const onTime = completedWithDueDate.filter(
    (task) => task.completedKey <= task.dueKey,
  );

  const daysToComplete = completedInRange.map(
    (task) =>
      (new Date(task.completedAt) - new Date(task.createdAt)) / DAY_MS,
  );

  // ---- Summary numbers ----
  const summary = {
    created: createdInRange.length,
    completed: completedInRange.length,
    createdAndDone: percent(
      createdInRange.filter((task) => task.status === 'DONE').length,
      createdInRange.length,
    ),
    averageDaysToComplete: daysToComplete.length
      ? round1(
          daysToComplete.reduce((total, days) => total + Math.max(days, 0), 0) /
            daysToComplete.length,
        )
      : null,
    onTimeRate: percent(onTime.length, completedWithDueDate.length),
    onTimeCount: onTime.length,
    onTimeOutOf: completedWithDueDate.length,
    overdueNow: rows.filter(isOverdue).length,
    openNow: rows.filter((task) => task.status !== 'DONE').length,
  };

  // ---- Created vs completed over time ----
  const bucketOf = (key) => (byWeek ? weekStart(key) : key);
  const buckets = new Map();
  const firstBucket = bucketOf(startKey);
  const lastBucket = bucketOf(todayKey);

  for (
    let key = firstBucket;
    key <= lastBucket;
    key = addDays(key, byWeek ? 7 : 1)
  ) {
    buckets.set(key, {
      key,
      label: byWeek ? `Week of ${shortLabel(key)}` : shortLabel(key),
      created: 0,
      completed: 0,
    });
  }

  createdInRange.forEach((task) => {
    const bucket = buckets.get(bucketOf(task.createdKey));
    if (bucket) bucket.created += 1;
  });
  completedInRange.forEach((task) => {
    const bucket = buckets.get(bucketOf(task.completedKey));
    if (bucket) bucket.completed += 1;
  });

  // ---- Projects ----
  const projects = new Map();
  rows.forEach((task) => {
    if (!task.project) return;
    const entry = projects.get(task.project.id) || {
      id: task.project.id,
      name: task.project.name,
      total: 0,
      done: 0,
      open: 0,
      overdue: 0,
      completedInRange: 0,
    };
    entry.total += 1;
    if (task.status === 'DONE') entry.done += 1;
    else entry.open += 1;
    if (isOverdue(task)) entry.overdue += 1;
    if (task.completedKey !== null && task.completedKey >= startKey) {
      entry.completedInRange += 1;
    }
    projects.set(task.project.id, entry);
  });

  // ---- People ----
  const people = new Map();
  rows.forEach((task) => {
    if (!task.assignee) return;
    const entry = people.get(task.assignee.id) || {
      id: task.assignee.id,
      name: `${task.assignee.firstName} ${task.assignee.lastName}`,
      completed: 0,
      open: 0,
      overdue: 0,
      onTime: 0,
      withDueDate: 0,
    };
    if (task.status !== 'DONE') entry.open += 1;
    if (isOverdue(task)) entry.overdue += 1;
    if (task.completedKey !== null && task.completedKey >= startKey) {
      entry.completed += 1;
      if (task.dueKey) {
        entry.withDueDate += 1;
        if (task.completedKey <= task.dueKey) entry.onTime += 1;
      }
    }
    people.set(task.assignee.id, entry);
  });

  return {
    range,
    from: startKey,
    to: todayKey,
    groupedBy: byWeek ? 'week' : 'day',
    timeZone,
    summary,
    trend: [...buckets.values()],
    projects: [...projects.values()]
      .map((project) => ({
        ...project,
        progress: percent(project.done, project.total) ?? 0,
      }))
      .sort((a, b) => b.overdue - a.overdue || b.open - a.open)
      .slice(0, 12),
    people: [...people.values()]
      .map(({ withDueDate, onTime, ...person }) => ({
        ...person,
        onTimeRate: percent(onTime, withDueDate),
      }))
      .sort((a, b) => b.completed - a.completed || b.open - a.open)
      .slice(0, 20),
  };
}

class ReportsService {
  constructor(prismaService) {
    this.prisma = prismaService;
  }

  // Same visibility as the dashboard: managers see all tasks,
  // employees only their own tasks in their projects
  async getTaskScope(user) {
    if (user.role !== 'EMPLOYEE') {
      return { parentTaskId: null };
    }

    const memberships = await this.prisma.projectMember.findMany({
      where: { userId: user.userId },
      select: { projectId: true },
    });

    return {
      parentTaskId: null,
      assigneeId: user.userId,
      projectId: { in: memberships.map((membership) => membership.projectId) },
    };
  }

  async getReport(user, rangeValue) {
    const requested = Number(rangeValue);
    const range = ALLOWED_RANGES.includes(requested) ? requested : 30;

    const tasks = await this.prisma.task.findMany({
      where: await this.getTaskScope(user),
      select: {
        id: true,
        status: true,
        createdAt: true,
        completedAt: true,
        dueDate: true,
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return buildReport(tasks, { range });
  }

  // ---------------- WORKLOAD ----------------
  // Managers and admins only: open work per person, optionally for one team
  async getWorkload(user, teamId) {
    if (user.role === 'EMPLOYEE') {
      throw new ForbiddenException('Only managers and admins can see team workload');
    }

    const teams = await this.prisma.team.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    const selectedTeam =
      typeof teamId === 'string' && teams.some((team) => team.id === teamId)
        ? teamId
        : null;

    const users = await this.prisma.user.findMany({
      where: {
        isActive: true,
        ...(selectedTeam ? { teamMemberships: { some: { teamId: selectedTeam } } } : {}),
      },
      select: { id: true, firstName: true, lastName: true, role: true },
    });

    const openTasks = await this.prisma.task.findMany({
      where: {
        status: { not: 'DONE' },
        ...(selectedTeam
          ? { OR: [{ assigneeId: { in: users.map((member) => member.id) } }, { assigneeId: null, project: { teamId: selectedTeam } }] }
          : {}),
      },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        dueDate: true,
        assigneeId: true,
        parentTaskId: true,
        project: { select: { name: true } },
      },
    });

    // Leave out admins who have no open tasks, so the list shows the team
    const people = users.filter(
      (member) =>
        member.role !== 'ADMIN' ||
        openTasks.some((task) => task.assigneeId === member.id),
    );

    return {
      teams,
      teamId: selectedTeam,
      ...buildWorkload(people, openTasks, { today: dayKey(new Date()) }),
    };
  }
}

Injectable()(ReportsService);
Reflect.defineMetadata('design:paramtypes', [PrismaService], ReportsService);

module.exports = { ReportsService, buildReport, dayKey };
