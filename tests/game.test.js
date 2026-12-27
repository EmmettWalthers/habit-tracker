import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/game.js';

test('check-ins award XP, undo reverses it, and difficulty edits preserve earned XP', () => {
  const day = '2026-12-26';
  let s = g.initialState(day);
  s = g.toggle(s, 'starter-1', day);
  assert.equal(g.totalXP(s), 10);
  s = g.saveHabit(s, { ...s.habits[0], difficulty: 'hard' }, day, 'starter-1');
  assert.equal(g.totalXP(s), 10);
  s = g.toggle(s, 'starter-1', day);
  assert.equal(g.totalXP(s), 0);
  s = g.toggle(s, 'starter-1', day);
  assert.equal(g.totalXP(s), 30);
});

test('streaks survive until a full day is missed and award capped bonuses', () => {
  let s = g.initialState('2026-12-20');
  for (let i = 0; i < 7; i++) s = g.toggle(s, 'starter-1', g.addDays('2026-12-20', i));
  assert.equal(g.overallStreak(s, '2026-12-26'), 7);
  assert.equal(g.overallStreak(s, '2026-12-27'), 7);
  assert.equal(g.overallStreak(s, '2026-12-28'), 0);
  assert.equal(g.bestStreak(s), 7);
  assert.equal(g.habitStreak(s, s.habits[0], '2026-12-27'), 7);
  assert.equal(g.habitStreak(s, s.habits[0], '2026-12-28'), 0);
  assert.deepEqual(s.checkins.map((c) => c.xp), [10, 12, 14, 16, 18, 20, 20]);
});

test('scheduled habits skip rest days and reject unscheduled check-ins', () => {
  let s = g.initialState('2026-12-25');
  s.habits[0].days = [1, 5];
  s = g.toggle(s, 'starter-1', '2026-12-25');
  assert.equal(g.toggle(s, 'starter-1', '2026-12-26'), s);
  assert.equal(g.habitStreak(s, s.habits[0], '2026-12-28'), 1);
  s = g.toggle(s, 'starter-1', '2026-12-28');
  assert.equal(g.habitStreak(s, s.habits[0], '2026-12-28'), 2);
});

test('levels, ranks, achievements, and deletion preserve consistent progress', () => {
  const day = '2026-12-26';
  let s = g.initialState(day);
  for (const h of s.habits) s = g.toggle(s, h.id, day);
  assert.equal(g.totalXP(s), 70);
  assert.equal(g.ACHIEVEMENTS.find((a) => a.id === 'perfect').value(s), 1);
  s = g.toggle(s, 'starter-1', day);
  assert.equal(g.ACHIEVEMENTS.find((a) => a.id === 'perfect').value(s), 0);
  s = g.toggle(s, 'starter-3', g.addDays(day, 1));
  s = g.toggle(s, 'starter-1', g.addDays(day, 1));
  assert.equal(g.levelInfo(g.totalXP(s)).level, 2);
  assert.equal(g.levelInfo(g.totalXP(s)).rank.name, 'Sprout');
  const before = g.totalXP(s);
  s = g.deleteHabit(s, 'starter-1');
  assert.equal(g.totalXP(s), before);
  assert.deepEqual(g.validateState(JSON.parse(JSON.stringify(s))), s);
  assert.equal(g.levelInfo(1100).rank.name, 'Legend');
});

test('validation rejects duplicate habits, invalid backups, and duplicate check-ins', () => {
  const day = '2026-12-26';
  const s = g.initialState(day);
  assert.match(g.validateHabit(s, { ...s.habits[0], name: '  ' }), /name/);
  assert.match(g.validateHabit(s, s.habits[0]), /already/);
  assert.match(g.validateHabit(s, { ...s.habits[0], name: 'New', days: [] }), /at least one day/);
  assert.throws(() => g.validateState({}));
  const checked = g.toggle(s, 'starter-1', day);
  assert.throws(() => g.validateState({ ...checked, checkins: [...checked.checkins, ...checked.checkins] }));
  assert.throws(() => g.validateState({ ...s, habits: [{ ...s.habits[0], createdAt: '2026-02-30' }] }));
});

test('local calendar dates handle daylight saving and year boundaries', () => {
  assert.equal(g.addDays('2026-03-07', 2), '2026-03-09');
  assert.equal(g.addDays('2026-10-31', 2), '2026-11-02');
  assert.equal(g.addDays('2026-12-31', 1), '2027-01-01');
});
