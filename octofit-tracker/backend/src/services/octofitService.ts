import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

const objectIdPattern = /^[a-f\d]{24}$/i;
const activityFocusAliases: Record<string, string> = {
  run: 'endurance',
  running: 'endurance',
  cycle: 'endurance',
  cycling: 'endurance',
  walk: 'endurance',
  walking: 'endurance',
  swim: 'endurance',
  swimming: 'endurance',
  strength: 'strength',
  weights: 'strength',
  weightlifting: 'strength',
};

function focusForActivity(type: string) {
  const normalizedType = type.trim().toLowerCase();
  return activityFocusAliases[normalizedType] ?? normalizedType;
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw badRequest('Activity must be an object');
  }

  const { userId, teamId, type, minutes } = input;
  if (typeof userId !== 'string' || !objectIdPattern.test(userId)) {
    throw badRequest('A valid userId is required');
  }
  if (typeof teamId !== 'string' || !objectIdPattern.test(teamId)) {
    throw badRequest('A valid teamId is required');
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw badRequest('An activity type is required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw badRequest('Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) {
    throw badRequest('The specified user or team does not exist');
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw badRequest('Team must be an object');
  }

  const { name, mascot } = input;
  const members = input.members === undefined ? [] : input.members;
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw badRequest('A team name is required');
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw badRequest('A team mascot is required');
  }
  if (
    !Array.isArray(members) ||
    !members.every((member): member is string => typeof member === 'string' && objectIdPattern.test(member))
  ) {
    throw badRequest('Team members must be valid user IDs');
  }

  const uniqueMemberIds = [...new Set(members)];
  const existingMembers = await Promise.all(uniqueMemberIds.map((memberId) => User.exists({ _id: memberId })));
  if (existingMembers.some((member) => !member)) {
    throw badRequest('One or more team members do not exist');
  }

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const teams = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1, 'team.name': 1 } },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);

  return teams.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw notFound('User not found');
  }

  const [activityPatterns, workouts] = await Promise.all([
    Activity.aggregate<{ _id: string; count: number }>([
      { $match: { user: user._id } },
      { $group: { _id: '$type', count: { $sum: 1 }, mostRecent: { $max: '$occurredAt' } } },
      { $sort: { count: -1, mostRecent: -1, _id: 1 } },
    ]),
    Workout.find().lean(),
  ]);

  const availableFocuses = new Set(workouts.map((workout) => workout.focus.trim().toLowerCase()));
  const preferredActivityFocus = activityPatterns
    .map(({ _id }) => focusForActivity(_id))
    .find((focus) => availableFocuses.has(focus));
  const goalFocus = user.fitnessGoal.trim().toLowerCase();
  const preferredFocus = preferredActivityFocus ?? (availableFocuses.has(goalFocus) ? goalFocus : undefined);
  const reason = preferredActivityFocus
    ? `Recommended based on your recent ${preferredActivityFocus} activity pattern.`
    : `Recommended to support your ${user.fitnessGoal} goal.`;

  return workouts
    .sort((left, right) => {
      const leftMatches = left.focus.trim().toLowerCase() === preferredFocus;
      const rightMatches = right.focus.trim().toLowerCase() === preferredFocus;
      return Number(rightMatches) - Number(leftMatches) || left.title?.localeCompare(right.title ?? '') || 0;
    })
    .map((workout) => ({
      ...workout,
      reason:
        workout.focus.trim().toLowerCase() === preferredFocus
          ? reason
          : `Alternative workout to support your ${user.fitnessGoal} goal.`,
    }));
}

export { User };
