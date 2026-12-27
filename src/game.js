export const STORAGE_KEY = 'sprout-habit-tracker-v1';
export const XP_PER_LEVEL = 100;

export const DIFFICULTIES = {
  easy: { label: 'Easy', xp: 10, hint: 'A tiny step' },
  medium: { label: 'Medium', xp: 20, hint: 'A little effort' },
  hard: { label: 'Hard', xp: 30, hint: 'A real challenge' },
};

export const CATEGORIES = ['Wellness', 'Fitness', 'Mind', 'Growth'];
export const COLORS = ['green', 'blue', 'orange', 'purple', 'pink', 'yellow'];
export const ICONS = ['droplets', 'book', 'dumbbell', 'wind', 'heart', 'moon', 'sun', 'apple', 'music', 'brain', 'footprints', 'coffee', 'leaf', 'pencil'];
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const RANKS = [
  { name: 'Seedling', level: 1, color: 'green', description: 'Every great adventure starts with a tiny seed.' },
  { name: 'Sprout', level: 2, color: 'blue', description: 'Your new habits are starting to take root.' },
  { name: 'Explorer', level: 3, color: 'orange', description: 'You are discovering what consistency can do.' },
  { name: 'Adventurer', level: 5, color: 'purple', description: 'Showing up is becoming second nature.' },
  { name: 'Champion', level: 8, color: 'pink', description: 'Your dedication is truly inspiring.' },
  { name: 'Legend', level: 12, color: 'yellow', description: 'A legendary commitment to growing every day.' },
];

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function parseDate(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDays(key, amount) {
  const date = parseDate(key);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}

export function weekday(key) {
  return parseDate(key).getDay();
}

export function formatDate(key, options = { weekday: 'long', month: 'long', day: 'numeric' }) {
  return parseDate(key).toLocaleDateString('en-US', options);
}

export function uid() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function initialState(today = dateKey(), starters = true) {
  const base = { version: 1, name: 'Explorer', habits: [], checkins: [] };
  if (!starters) return base;
  const habits = [
    { name: 'Drink a glass of water', description: 'Give your body a refreshing start.', icon: 'droplets', color: 'blue', category: 'Wellness', difficulty: 'easy' },
    { name: 'Read for 15 minutes', description: 'A few pages can open a whole new world.', icon: 'book', color: 'purple', category: 'Mind', difficulty: 'medium' },
    { name: 'Get moving', description: 'Take a walk, dance, or do a workout.', icon: 'dumbbell', color: 'orange', category: 'Fitness', difficulty: 'hard' },
    { name: 'Take five mindful breaths', description: 'Pause for a moment and just breathe.', icon: 'wind', color: 'green', category: 'Wellness', difficulty: 'easy' },
  ];
  return {
    ...base,
    habits: habits.map((habit, index) => ({ ...habit, id: `starter-${index + 1}`, days: [...ALL_DAYS], createdAt: today, archived: false })),
  };
}

export function isScheduled(habit, day) {
  return !habit.archived && day >= habit.createdAt && habit.days.includes(weekday(day));
}

export function findCheckin(state, habitId, day) {
  return state.checkins.find((entry) => entry.habitId === habitId && entry.date === day);
}

export function habitStreak(state, habit, today) {
  const completed = new Set(state.checkins.filter((entry) => entry.habitId === habit.id).map((entry) => entry.date));
  if (!completed.size) return 0;
  const first = [...completed].sort()[0];
  let streak = 0;
  for (let day = today; day >= first; day = addDays(day, -1)) {
    if (completed.has(day)) streak += 1;
    else if (day !== today && habit.days.includes(weekday(day))) break;
  }
  return streak;
}

export function activeDays(state) {
  return new Set(state.checkins.map((entry) => entry.date));
}

export function overallStreak(state, today) {
  const days = activeDays(state);
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

export function bestStreak(state) {
  const days = [...activeDays(state)].sort();
  let best = 0;
  let current = 0;
  let previous = null;
  for (const day of days) {
    current = previous && addDays(previous, 1) === day ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  }
  return best;
}

export function totalXP(state) {
  return state.checkins.reduce((sum, entry) => sum + entry.xp, 0);
}

export function levelInfo(xp) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const rank = [...RANKS].reverse().find((item) => level >= item.level);
  const nextRank = RANKS.find((item) => item.level > level) ?? null;
  return { level, current: xp % XP_PER_LEVEL, remaining: XP_PER_LEVEL - (xp % XP_PER_LEVEL), rank, nextRank };
}

export function rewardFor(state, habit, today) {
  const base = DIFFICULTIES[habit.difficulty].xp;
  const bonus = Math.min(habitStreak(state, habit, today), 5) * 2;
  return { base, bonus, xp: base + bonus };
}

export function toggle(state, habitId, today) {
  const habit = state.habits.find((item) => item.id === habitId);
  if (!habit || habit.archived) return state;
  const existing = findCheckin(state, habitId, today);
  if (existing) {
    return {
      ...state,
      checkins: state.checkins
        .filter((entry) => entry !== existing)
        .map((entry) => entry.date === today ? { ...entry, perfect: false } : entry),
    };
  }
  if (!isScheduled(habit, today)) return state;
  const next = {
    ...state,
    checkins: [...state.checkins, { habitId, date: today, xp: rewardFor(state, habit, today).xp, perfect: false }],
  };
  const scheduled = next.habits.filter((item) => isScheduled(item, today));
  const perfect = scheduled.length > 0 && scheduled.every((item) => findCheckin(next, item.id, today));
  if (!perfect) return next;
  return {
    ...next,
    checkins: next.checkins.map((entry) => entry.date === today ? { ...entry, perfect: true } : entry),
  };
}

export function validateHabit(state, input, editingId = null) {
  const name = input.name.trim();
  if (!name) return 'Give your habit a name.';
  if (name.length > 60) return 'Keep the habit name to 60 characters or fewer.';
  if (input.description.length > 120) return 'Keep the description to 120 characters or fewer.';
  if (!input.days.length) return 'Choose at least one day for this habit.';
  if (state.habits.some((habit) => habit.id !== editingId && habit.name.trim().toLowerCase() === name.toLowerCase())) {
    return 'You already have a habit with this name. Check your archived habits, too.';
  }
  return '';
}

export function saveHabit(state, input, today, editingId = null) {
  const error = validateHabit(state, input, editingId);
  if (error) throw new Error(error);
  const fields = {
    name: input.name.trim(),
    description: input.description.trim(),
    icon: input.icon,
    color: input.color,
    category: input.category,
    difficulty: input.difficulty,
    days: [...input.days].sort(),
  };
  if (editingId) {
    return { ...state, habits: state.habits.map((habit) => habit.id === editingId ? { ...habit, ...fields } : habit) };
  }
  return { ...state, habits: [...state.habits, { ...fields, id: uid(), createdAt: today, archived: false }] };
}

export function deleteHabit(state, id) {
  // Retain check-ins so deleting a habit never removes previously earned XP.
  return { ...state, habits: state.habits.filter((habit) => habit.id !== id) };
}

export function setArchived(state, id, archived) {
  return { ...state, habits: state.habits.map((habit) => habit.id === id ? { ...habit, archived } : habit) };
}

export const ACHIEVEMENTS = [
  { id: 'first', name: 'First steps', description: 'Complete your first check-in.', icon: 'footprints', color: 'green', target: 1, value: (s) => s.checkins.length },
  { id: 'perfect', name: 'Perfect day', description: 'Complete every scheduled habit in one day.', icon: 'sun', color: 'yellow', target: 1, value: (s) => new Set(s.checkins.filter((c) => c.perfect).map((c) => c.date)).size },
  { id: 'streak3', name: 'On a roll', description: 'Reach a 3-day check-in streak.', icon: 'flame', color: 'orange', target: 3, value: (s) => bestStreak(s) },
  { id: 'ten', name: 'Getting the hang of it', description: 'Complete 10 habit check-ins.', icon: 'check', color: 'blue', target: 10, value: (s) => s.checkins.length },
  { id: 'streak7', name: 'Week of wonder', description: 'Reach a 7-day check-in streak.', icon: 'flame', color: 'pink', target: 7, value: (s) => bestStreak(s) },
  { id: 'five', name: 'Growing garden', description: 'Have 5 active habits at once.', icon: 'leaf', color: 'green', target: 5, value: (s) => s.habits.filter((h) => !h.archived).length },
  { id: 'xp500', name: 'XP collector', description: 'Earn 500 XP.', icon: 'zap', color: 'purple', target: 500, value: (s) => totalXP(s) },
  { id: 'streak30', name: 'Unstoppable', description: 'Reach a 30-day check-in streak.', icon: 'crown', color: 'yellow', target: 30, value: (s) => bestStreak(s) },
];

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(parseDate(value)) === value;
}

export function validateState(data) {
  const fail = () => { throw new Error('This backup is not valid Sprout data.'); };
  if (!data || typeof data !== 'object' || data.version !== 1) fail();
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 24) fail();
  if (!Array.isArray(data.habits) || !Array.isArray(data.checkins)) fail();
  const ids = new Set();
  const names = new Set();
  const habits = data.habits.map((habit) => {
    if (!habit || typeof habit !== 'object') fail();
    if (typeof habit.id !== 'string' || !habit.id || ids.has(habit.id)) fail();
    if (typeof habit.name !== 'string' || !habit.name.trim() || habit.name.length > 60) fail();
    if (names.has(habit.name.trim().toLowerCase())) fail();
    if (typeof habit.description !== 'string' || habit.description.length > 120) fail();
    if (!ICONS.includes(habit.icon) || !COLORS.includes(habit.color) || !CATEGORIES.includes(habit.category)) fail();
    if (!Object.hasOwn(DIFFICULTIES, habit.difficulty)) fail();
    if (!Array.isArray(habit.days) || !habit.days.length || new Set(habit.days).size !== habit.days.length || habit.days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) fail();
    if (!validDate(habit.createdAt) || typeof habit.archived !== 'boolean') fail();
    ids.add(habit.id);
    names.add(habit.name.trim().toLowerCase());
    return {
      id: habit.id, name: habit.name, description: habit.description, icon: habit.icon,
      color: habit.color, category: habit.category, difficulty: habit.difficulty,
      days: [...habit.days], createdAt: habit.createdAt, archived: habit.archived,
    };
  });
  const seen = new Set();
  const checkins = data.checkins.map((entry) => {
    if (!entry || typeof entry !== 'object') fail();
    if (typeof entry.habitId !== 'string' || !entry.habitId || !validDate(entry.date)) fail();
    if (!Number.isInteger(entry.xp) || entry.xp < 10 || entry.xp > 40) fail();
    const key = JSON.stringify([entry.habitId, entry.date]);
    if (seen.has(key)) fail();
    seen.add(key);
    return { habitId: entry.habitId, date: entry.date, xp: entry.xp, perfect: entry.perfect === true };
  });
  return { version: 1, name: data.name.trim(), habits, checkins };
}
