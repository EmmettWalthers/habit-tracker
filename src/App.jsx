import React, { useEffect, useRef, useState } from 'react';
import {
  Archive, ArrowRight, CalendarDays, Check, ChevronRight, Crown, Download,
  Flame, House, Info, ListChecks, Lock, Pencil, Plus, RotateCcw, Search,
  Settings, Shield, Sparkles, Sprout, Star, Target, Trash2, Trophy, Upload, X, Zap,
} from 'lucide-react';
import * as game from './game.js';
import { HabitIcon, Mascot, Progress, iconMap } from './visuals.jsx';

const pages = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'habits', label: 'My habits', icon: ListChecks },
  { id: 'journey', label: 'My journey', icon: Trophy },
];
const weekOrder = [1, 2, 3, 4, 5, 6, 0];
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function currentPage() {
  const hash = window.location.hash.replace('#/', '');
  return pages.some((page) => page.id === hash) ? hash : 'today';
}

function scheduleLabel(days) {
  if (days.length === 7) return 'Every day';
  if (days.length === 5 && [1, 2, 3, 4, 5].every((day) => days.includes(day))) return 'Weekdays';
  if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
  return weekOrder.filter((day) => days.includes(day)).map((day) => dayNames[day].slice(0, 3)).join(', ');
}

function loadState(today) {
  try {
    const raw = localStorage.getItem(game.STORAGE_KEY);
    if (raw !== null) return { state: game.validateState(JSON.parse(raw)), error: '', blocked: false };
    const state = game.initialState(today);
    localStorage.setItem(game.STORAGE_KEY, JSON.stringify(state));
    return { state, error: '', blocked: false };
  } catch {
    let blocked = false;
    try { blocked = localStorage.getItem(game.STORAGE_KEY) !== null; } catch { /* Storage may be unavailable. */ }
    return {
      state: game.initialState(today),
      blocked,
      error: blocked
        ? 'Your saved data could not be read. It has been kept untouched. Restore a backup or reset your data in Settings to continue.'
        : 'Browser storage is unavailable. You can still use Sprout, but changes may not persist after closing this page.',
    };
  }
}

function Modal({ title, onClose, children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-labelledby="modal-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}
    >
      <div className="modal-content">
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={21} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function HabitForm({ habit, state, onSave, onClose }) {
  const [form, setForm] = useState(() => habit ? { ...habit, days: [...habit.days] } : {
    name: '', description: '', icon: 'leaf', color: 'green', category: 'Wellness',
    difficulty: 'easy', days: [...game.ALL_DAYS],
  });
  const [error, setError] = useState('');
  const update = (key, value) => { setForm((previous) => ({ ...previous, [key]: value })); setError(''); };

  function submit(event) {
    event.preventDefault();
    const validation = game.validateHabit(state, form, habit?.id);
    if (validation) { setError(validation); return; }
    const result = onSave(form);
    if (result) setError(result);
  }

  return (
    <Modal title={habit ? 'Edit habit' : 'Plant a new habit'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="modal-intro">{habit ? 'Adjust your habit to fit your life. Previously earned XP stays the same.' : 'Start small. Even a tiny habit can grow into something wonderful.'}</p>
        <label className="field">
          <span>Habit name</span>
          <input autoFocus name="name" value={form.name} maxLength={60} placeholder="e.g. Stretch for five minutes" onChange={(e) => update('name', e.target.value)} required />
        </label>
        <label className="field">
          <span>Description <small>(optional)</small></span>
          <input name="description" value={form.description} maxLength={120} placeholder="A little reminder of why this matters" onChange={(e) => update('description', e.target.value)} />
        </label>
        <fieldset>
          <legend>Difficulty</legend>
          <div className="difficulty-options">
            {Object.entries(game.DIFFICULTIES).map(([key, value]) => (
              <button type="button" key={key} className={`difficulty-option ${form.difficulty === key ? 'selected' : ''}`} aria-pressed={form.difficulty === key} onClick={() => update('difficulty', key)}>
                <strong>{value.label}</strong><span><Zap size={14} /> {value.xp} XP</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Repeat on</legend>
          <div className="day-picker">
            {weekOrder.map((day) => (
              <button type="button" key={day} aria-label={dayNames[day]} aria-pressed={form.days.includes(day)} className={form.days.includes(day) ? 'selected' : ''} onClick={() => update('days', form.days.includes(day) ? form.days.filter((d) => d !== day) : [...form.days, day])}>
                {dayNames[day].slice(0, 2)}
              </button>
            ))}
          </div>
          <div className="schedule-shortcuts">
            <button type="button" onClick={() => update('days', [...game.ALL_DAYS])}>Every day</button>
            <button type="button" onClick={() => update('days', [1, 2, 3, 4, 5])}>Weekdays</button>
            <button type="button" onClick={() => update('days', [0, 6])}>Weekends</button>
          </div>
        </fieldset>
        <label className="field">
          <span>Category</span>
          <select value={form.category} onChange={(e) => update('category', e.target.value)}>
            {game.CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <fieldset>
          <legend>Make it yours</legend>
          <div className="icon-picker">
            {game.ICONS.map((icon) => {
              const Icon = iconMap[icon];
              return <button type="button" key={icon} aria-label={`Icon: ${icon}`} aria-pressed={form.icon === icon} className={`${form.color} ${form.icon === icon ? 'selected' : ''}`} onClick={() => update('icon', icon)}><Icon size={21} /></button>;
            })}
          </div>
          <div className="color-picker">
            {game.COLORS.map((color) => (
              <button type="button" key={color} className={`swatch ${color} ${form.color === color ? 'selected' : ''}`} aria-label={`Color: ${color}`} aria-pressed={form.color === color} onClick={() => update('color', color)}>
                {form.color === color && <Check size={16} />}
              </button>
            ))}
          </div>
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="button primary">{habit ? 'Save changes' : 'Create habit'}</button>
        </div>
      </form>
    </Modal>
  );
}

function SettingsForm({ state, onName, onExport, onImport, onReset, onClose }) {
  const [name, setName] = useState(state.name);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  async function importFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Choose a backup smaller than 5 MB.');
      const data = game.validateState(JSON.parse(await file.text()));
      onImport(data);
    } catch (err) {
      setError(err instanceof SyntaxError ? 'This file is not a valid JSON backup.' : err.message);
    }
    event.target.value = '';
  }
  return (
    <Modal title="Your settings" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) { setError('Enter a display name.'); return; }
        onName(name.trim());
      }}>
        <label className="field">
          <span>Display name</span>
          <input autoFocus value={name} maxLength={24} onChange={(e) => { setName(e.target.value); setError(''); }} />
        </label>
        <button className="button primary" type="submit">Save name</button>
      </form>
      <div className="settings-section">
        <h3>Your data stays with you</h3>
        <p>Sprout saves your habits and progress in this browser. No account is needed. Download a backup to keep a copy or move your progress to another browser.</p>
        <div className="settings-buttons">
          <button className="button secondary" onClick={onExport}><Download size={17} /> Export backup</button>
          <button className="button secondary" onClick={() => fileRef.current.click()}><Upload size={17} /> Import backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importFile} aria-label="Import backup file" />
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="settings-section">
        <h3>Start fresh</h3>
        <p>Remove all habits, check-ins, and progress from this browser.</p>
        <button className="button danger-outline" onClick={onReset}><Trash2 size={17} /> Reset all data</button>
      </div>
    </Modal>
  );
}

function Empty({ title, text, action, onAction }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Sprout size={32} /></span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && <button className="button primary" onClick={onAction}>{action}</button>}
    </div>
  );
}

export default function App() {
  const [today, setToday] = useState(game.dateKey);
  const [loaded] = useState(() => loadState(game.dateKey()));
  const [state, setState] = useState(loaded.state);
  const stateRef = useRef(loaded.state);
  const blockedRef = useRef(loaded.blocked);
  const [storageError, setStorageError] = useState(loaded.error);
  const [page, setPage] = useState(currentPage);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('All');
  const [manageTab, setManageTab] = useState('active');
  const [search, setSearch] = useState('');
  const [selectedDay, setSelectedDay] = useState(null);
  const [confetti, setConfetti] = useState(0);
  const unsavedRef = useRef(false);

  useEffect(() => {
    const syncDate = () => setToday(game.dateKey());
    const onHash = () => { setPage(currentPage()); window.scrollTo(0, 0); };
    const onStorage = (event) => {
      if (event.key !== game.STORAGE_KEY && event.key !== null) return;
      const next = loadState(game.dateKey());
      stateRef.current = next.state;
      blockedRef.current = next.blocked;
      unsavedRef.current = false;
      setState(next.state);
      setStorageError(next.error);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', syncDate);
    const timer = setInterval(syncDate, 15000);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', syncDate);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!confetti) return;
    const timer = setTimeout(() => setConfetti(0), 1800);
    return () => clearTimeout(timer);
  }, [confetti]);

  function notify(message, type = 'success') {
    setToast({ message, type, id: game.uid() });
  }

  function commit(transform, replace = false) {
    if (blockedRef.current && !replace) {
      notify('Restore a backup or reset your data in Settings before making changes.', 'error');
      return null;
    }
    let previous = stateRef.current;
    if (!replace && !unsavedRef.current) {
      try {
        const raw = localStorage.getItem(game.STORAGE_KEY);
        if (raw !== null) previous = game.validateState(JSON.parse(raw));
      } catch {
        // Keep the current in-memory state if the latest stored value cannot be read.
        try {
          if (localStorage.getItem(game.STORAGE_KEY) !== null) {
            blockedRef.current = true;
            setStorageError('Your saved data could not be read. Restore a backup or reset your data in Settings to continue.');
            return null;
          }
        } catch { /* Continue in memory when storage is unavailable. */ }
      }
    }
    const next = transform(previous);
    stateRef.current = next;
    setState(next);
    try {
      localStorage.setItem(game.STORAGE_KEY, JSON.stringify(next));
      unsavedRef.current = false;
      blockedRef.current = false;
      setStorageError('');
    } catch {
      unsavedRef.current = true;
      if (replace) blockedRef.current = false;
      setStorageError('Your latest changes could not be saved in this browser. Export a backup in Settings to keep your progress.');
    }
    return { previous, next };
  }

  const xp = game.totalXP(state);
  const level = game.levelInfo(xp);
  const streak = game.overallStreak(state, today);
  const best = game.bestStreak(state);
  const todaysCheckins = state.checkins.filter((entry) => entry.date === today);
  const todayXP = todaysCheckins.reduce((sum, entry) => sum + entry.xp, 0);
  const activeHabits = state.habits.filter((habit) => !habit.archived);
  const dailyHabits = activeHabits.filter((habit) => game.isScheduled(habit, today) || game.findCheckin(state, habit.id, today));
  const completedCount = dailyHabits.filter((habit) => game.findCheckin(state, habit.id, today)).length;
  const allDone = dailyHabits.length > 0 && completedCount === dailyHabits.length;
  const unlocked = game.ACHIEVEMENTS.filter((achievement) => achievement.value(state) >= achievement.target);
  const close = () => setModal(null);

  function handleCheckin(habit) {
    const now = game.dateKey();
    setToday(now);
    const result = commit((previous) => game.toggle(previous, habit.id, now));
    if (!result || result.previous === result.next) return;
    const before = game.levelInfo(game.totalXP(result.previous));
    const after = game.levelInfo(game.totalXP(result.next));
    const entry = game.findCheckin(result.next, habit.id, now);
    if (!entry) {
      notify(`Check-in undone. ${game.findCheckin(result.previous, habit.id, now).xp} XP removed.`, 'neutral');
      return;
    }
    const newAchievements = game.ACHIEVEMENTS.filter((a) => a.value(result.previous) < a.target && a.value(result.next) >= a.target);
    if (after.level > before.level) {
      notify(`+${entry.xp} XP! Level ${after.level} reached${after.rank.name !== before.rank.name ? ` — welcome to ${after.rank.name}!` : '. Keep growing!'}`);
      setConfetti(Date.now());
    } else if (newAchievements.length) {
      notify(`+${entry.xp} XP! Achievement unlocked: ${newAchievements.map((a) => a.name).join(', ')}.`);
      setConfetti(Date.now());
    } else {
      notify(`+${entry.xp} XP! ${habit.name} completed.`);
    }
  }

  function saveHabit(form) {
    try {
      const now = game.dateKey();
      const result = commit((previous) => game.saveHabit(previous, form, now, modal.habit?.id));
      if (!result) return 'Your changes could not be applied. Check the storage message above.';
      notify(modal.habit ? 'Habit updated.' : 'New habit planted. Let’s help it grow!');
      close();
      return '';
    } catch (error) {
      return error.message;
    }
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(stateRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sprout-backup-${game.dateKey()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const openNew = () => setModal({ type: 'habit' });
  const openSettings = () => setModal({ type: 'settings' });
  const days = game.activeDays(state);
  const week = Array.from({ length: 7 }, (_, index) => game.addDays(today, index - 6));
  const displayedDay = selectedDay && week.includes(selectedDay) ? selectedDay : today;

  function renderToday() {
    const visible = dailyHabits.filter((habit) => {
      const done = Boolean(game.findCheckin(state, habit.id, today));
      return (filter === 'all' || (filter === 'done' ? done : !done)) && (category === 'All' || habit.category === category);
    });
    const otherHabits = activeHabits.filter((habit) => !dailyHabits.includes(habit));
    const selectedEntries = state.checkins.filter((entry) => entry.date === displayedDay);
    return (
      <>
        <div className="page-heading">
          <div>
            <div className="eyebrow"><CalendarDays size={15} /> {game.formatDate(today)}</div>
            <h1>Hey, {state.name}! <span className="wave" aria-hidden="true">👋</span></h1>
            <p>A little progress today makes a brighter tomorrow.</p>
          </div>
          <button className="button primary heading-action" onClick={openNew}><Plus size={20} /> New habit</button>
        </div>

        <section className="hero">
          <div className="hero-copy">
            <span className="hero-tag"><Sparkles size={14} /> YOUR DAILY ADVENTURE</span>
            <h2>{allDone ? <>You did it!<br />Amazing day!</> : completedCount > 0 ? <>Nice work!<br />Keep growing.</> : <>Small habits.<br />Big adventures.</>}</h2>
            <p>{allDone ? 'Every habit is complete. Take a moment to celebrate your progress!' : completedCount > 0 ? `${completedCount} of ${dailyHabits.length} habits done. Pip is cheering you on!` : 'Every check-in helps you level up. Ready to grow a little today?'}</p>
            <div className="hero-progress">
              <Progress value={completedCount} max={dailyHabits.length || 1} label="Daily habit progress" />
              <span>{completedCount}/{dailyHabits.length} completed</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="art-circle" />
            <span className="art-spark spark-one">✦</span>
            <span className="art-spark spark-two">✦</span>
            <span className="art-dot dot-one" />
            <span className="art-dot dot-two" />
            <div className="speech-bubble">{allDone ? 'Amazing work!' : completedCount ? 'You’ve got this!' : 'Let’s grow together!'}</div>
            <Mascot happy={completedCount > 0} />
          </div>
        </section>

        <div className="dashboard-grid">
          <div className="main-column">
            <section className="panel week-panel">
              <div className="section-heading">
                <h2>Your last 7 days</h2>
                <span className="muted small">{week.filter((day) => days.has(day)).length} active {week.filter((day) => days.has(day)).length === 1 ? 'day' : 'days'}</span>
              </div>
              <div className="week-strip">
                {week.map((day) => {
                  const count = state.checkins.filter((entry) => entry.date === day).length;
                  return (
                    <button key={day} className={`week-day ${day === today ? 'is-today' : ''} ${day === displayedDay ? 'selected' : ''}`} onClick={() => setSelectedDay(day)} aria-pressed={day === displayedDay} aria-label={`${game.formatDate(day)}: ${count} check-ins`}>
                      <span>{day === today ? 'Today' : game.formatDate(day, { weekday: 'short' })}</span>
                      <span className={`day-circle ${count ? 'active' : ''}`}>{count ? <Check size={19} strokeWidth={3} /> : game.parseDate(day).getDate()}</span>
                    </button>
                  );
                })}
              </div>
              {displayedDay !== today && (
                <div className="history-detail" aria-live="polite">
                  <strong>{game.formatDate(displayedDay)}</strong>
                  {selectedEntries.length ? (
                    <p>{selectedEntries.length} check-in{selectedEntries.length === 1 ? '' : 's'} · {selectedEntries.reduce((sum, entry) => sum + entry.xp, 0)} XP earned</p>
                  ) : <p>No check-ins recorded on this day.</p>}
                  {selectedEntries.length > 0 && <ul>{selectedEntries.map((entry) => <li key={entry.habitId}>{state.habits.find((h) => h.id === entry.habitId)?.name ?? 'Deleted habit'} <span>+{entry.xp} XP</span></li>)}</ul>}
                  <button className="text-button" onClick={() => setSelectedDay(null)}>Back to today</button>
                </div>
              )}
            </section>

            <section className="habits-section">
              <div className="section-heading">
                <div className="title-with-count"><h2>Today’s habits</h2><span className="count-badge">{completedCount}/{dailyHabits.length}</span></div>
                <a className="text-button" href="#/habits">Manage <ChevronRight size={16} /></a>
              </div>
              <div className="filter-row">
                <div className="tabs" aria-label="Filter check-ins">
                  {[['all', 'All habits'], ['todo', 'To do'], ['done', 'Completed']].map(([key, label]) => (
                    <button key={key} className={filter === key ? 'selected' : ''} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
                  ))}
                </div>
                <select className="compact-select" aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="All">All categories</option>
                  {game.CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
              <div className="habit-list">
                {visible.map((habit) => {
                  const entry = game.findCheckin(state, habit.id, today);
                  const reward = entry?.xp ?? game.rewardFor(state, habit, today).xp;
                  const habitStreak = game.habitStreak(state, habit, today);
                  return (
                    <article className={`habit-card ${entry ? 'completed' : ''}`} key={habit.id} data-testid="daily-habit">
                      <HabitIcon icon={habit.icon} color={habit.color} />
                      <div className="habit-info">
                        <h3>{habit.name}</h3>
                        {habit.description && <p>{habit.description}</p>}
                        <div className="habit-meta">
                          <span className="xp-label"><Zap size={13} fill="currentColor" /> +{reward} XP</span>
                          <span className={habitStreak ? 'streak-label active' : 'streak-label'}><Flame size={14} /> {habitStreak} streak</span>
                          <span className="category-label">{habit.category}</span>
                        </div>
                      </div>
                      <button className="icon-button edit-button" aria-label={`Edit ${habit.name}`} onClick={() => setModal({ type: 'habit', habit })}><Pencil size={17} /></button>
                      <button className={`check-button ${entry ? 'checked' : ''}`} onClick={() => handleCheckin(habit)} aria-pressed={Boolean(entry)} aria-label={entry ? `Undo check-in for ${habit.name}` : `Complete ${habit.name}`} title={entry ? 'Undo today’s check-in' : 'Complete habit'}>
                        <Check size={23} strokeWidth={3} />
                      </button>
                    </article>
                  );
                })}
                {!visible.length && (
                  dailyHabits.length === 0
                    ? <Empty title="A fresh patch of garden" text={activeHabits.length ? 'No habits are scheduled for today. Enjoy your rest or plant a new habit.' : 'Create your first habit and start earning XP.'} action="Create a habit" onAction={openNew} />
                    : <Empty title={filter === 'done' ? 'Your wins will appear here' : filter === 'todo' && allDone ? 'All done for today!' : 'No matching habits'} text={filter === 'todo' && allDone ? 'You completed every habit scheduled for today.' : 'Try another filter or complete a habit to see it here.'} action="Show all habits" onAction={() => { setFilter('all'); setCategory('All'); }} />
                )}
              </div>
              {otherHabits.length > 0 && <p className="other-habits"><CalendarDays size={15} /> {otherHabits.length} more {otherHabits.length === 1 ? 'habit is' : 'habits are'} scheduled for other days. <a href="#/habits">View all</a></p>}
              <button className="add-inline" onClick={openNew}><Plus size={18} /> Add a new habit</button>
            </section>
          </div>

          <aside className="right-column">
            <section className="panel level-panel">
              <div className="section-heading"><h2>Your player</h2><span className="level-pill">LVL {level.level}</span></div>
              <div className="player-row">
                <div className={`rank-emblem ${level.rank.color}`}><Sprout size={35} /></div>
                <div><h3>{level.rank.name}</h3><p>Level {level.level} adventurer</p></div>
              </div>
              <div className="xp-summary"><strong>{level.current} <span>/ {game.XP_PER_LEVEL} XP</span></strong><span>{xp} total XP</span></div>
              <Progress value={level.current} label="Experience toward next level" />
              <p className="panel-note">{level.remaining} XP until level {level.level + 1}. You’re getting there!</p>
              <a className="panel-link" href="#/journey">Explore your journey <ArrowRight size={16} /></a>
            </section>

            <section className="panel streak-panel">
              <div className="streak-top">
                <div className="flame-bubble"><Flame size={32} fill="currentColor" /></div>
                <div><div className="streak-number">{streak} <span>day{streak === 1 ? '' : 's'}</span></div><h2>Current streak</h2></div>
              </div>
              <p>{todaysCheckins.length ? 'Your streak is safe for today. See you tomorrow!' : streak ? 'Complete a habit today to keep your streak alive.' : 'Complete your first habit to light up your streak.'}</p>
              <div className="streak-bottom"><span>Best streak</span><strong><Trophy size={15} /> {best} {best === 1 ? 'day' : 'days'}</strong></div>
            </section>

            <section className="panel quest-panel">
              <div className="section-heading"><h2>Daily quests</h2><Target size={20} className="purple-text" /></div>
              <div className="quest">
                <span className={`quest-icon ${todaysCheckins.length ? 'done' : 'orange'}`}>{todaysCheckins.length ? <Check size={19} /> : <Zap size={19} />}</span>
                <div><strong>Show up for yourself</strong><p>{Math.min(todaysCheckins.length, 1)}/1 check-in</p><Progress value={Math.min(todaysCheckins.length, 1)} max={1} label="First check-in quest" className="thin orange-progress" /></div>
              </div>
              <div className="quest">
                <span className={`quest-icon ${allDone ? 'done' : 'purple'}`}>{allDone ? <Check size={19} /> : <Star size={19} />}</span>
                <div><strong>Make it a perfect day</strong><p>{completedCount}/{dailyHabits.length} habits completed</p><Progress value={completedCount} max={dailyHabits.length || 1} label="Perfect day quest" className="thin purple-progress" /></div>
              </div>
              <div className="today-earned"><span>Earned today</span><strong><Zap size={16} fill="currentColor" /> {todayXP} XP</strong></div>
            </section>
            <p className="local-note"><Shield size={15} /> Saved on this device. No account needed.</p>
          </aside>
        </div>
      </>
    );
  }

  function renderHabits() {
    const archived = manageTab === 'archived';
    const list = state.habits.filter((habit) => habit.archived === archived && `${habit.name} ${habit.description} ${habit.category}`.toLowerCase().includes(search.toLowerCase().trim()));
    return (
      <>
        <div className="page-heading">
          <div><div className="eyebrow"><Sprout size={15} /> YOUR PERSONAL GARDEN</div><h1>My habits</h1><p>Choose the little things you want to grow into great things.</p></div>
          <button className="button primary heading-action" onClick={openNew}><Plus size={20} /> New habit</button>
        </div>
        <div className="manage-toolbar">
          <div className="tabs">
            <button className={!archived ? 'selected' : ''} aria-pressed={!archived} onClick={() => setManageTab('active')}>Active ({activeHabits.length})</button>
            <button className={archived ? 'selected' : ''} aria-pressed={archived} onClick={() => setManageTab('archived')}>Archived ({state.habits.length - activeHabits.length})</button>
          </div>
          <label className="search"><Search size={18} /><input type="search" placeholder="Search habits" aria-label="Search habits" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        </div>
        <div className="manage-grid">
          {list.map((habit) => {
            const entries = state.checkins.filter((entry) => entry.habitId === habit.id);
            const earned = entries.reduce((sum, entry) => sum + entry.xp, 0);
            return (
              <article className="panel manage-card" key={habit.id} data-testid="managed-habit">
                <div className="manage-card-top">
                  <HabitIcon icon={habit.icon} color={habit.color} />
                  <span className="category-pill">{habit.category}</span>
                </div>
                <h2>{habit.name}</h2>
                <p className="manage-description">{habit.description || 'One small step toward a better day.'}</p>
                <div className="manage-tags"><span><CalendarDays size={15} /> {scheduleLabel(habit.days)}</span><span className="xp-label"><Zap size={14} /> {game.DIFFICULTIES[habit.difficulty].xp} XP · {game.DIFFICULTIES[habit.difficulty].label}</span></div>
                <div className="manage-stats">
                  <div><strong>{entries.length}</strong><span>Check-ins</span></div>
                  <div><strong>{game.habitStreak(state, habit, today)}</strong><span>Current streak</span></div>
                  <div><strong>{earned}</strong><span>XP earned</span></div>
                </div>
                <div className="manage-actions">
                  {archived ? (
                    <button className="button secondary small-button" onClick={() => { if (commit((s) => game.setArchived(s, habit.id, false))) notify('Habit restored.'); }}><RotateCcw size={16} /> Restore</button>
                  ) : (
                    <>
                      <button className="button secondary small-button" aria-label={`Edit ${habit.name}`} onClick={() => setModal({ type: 'habit', habit })}><Pencil size={16} /> Edit</button>
                      <button className="button ghost small-button" aria-label={`Archive ${habit.name}`} onClick={() => { if (commit((s) => game.setArchived(s, habit.id, true))) notify('Habit archived. You can restore it anytime.'); }}><Archive size={16} /> Archive</button>
                    </>
                  )}
                  <button className="icon-button delete-button" aria-label={`Delete ${habit.name}`} onClick={() => setModal({ type: 'delete', habit })}><Trash2 size={18} /></button>
                </div>
              </article>
            );
          })}
        </div>
        {!list.length && <Empty title={search ? 'No habits found' : archived ? 'Nothing archived yet' : 'Your garden is waiting'} text={search ? 'Try searching for a different name or category.' : archived ? 'Archive a habit when you want to take a break. Its history and XP will stay with you.' : 'Plant a new habit and make your first small step.'} action={search ? 'Clear search' : archived ? null : 'Create a habit'} onAction={search ? () => setSearch('') : openNew} />}
      </>
    );
  }

  function renderJourney() {
    const activity = Array.from({ length: 28 }, (_, index) => game.addDays(today, index - 27));
    return (
      <>
        <div className="page-heading"><div><div className="eyebrow"><Trophy size={15} /> EVERY STEP COUNTS</div><h1>My journey</h1><p>Look how far you’ve come, {state.name}. Keep growing!</p></div></div>
        <div className="stats-grid">
          <div className="panel stat-card"><span className="stat-icon green"><Sprout /></span><div><strong>{level.level}</strong><span>Level · {level.rank.name}</span></div></div>
          <div className="panel stat-card"><span className="stat-icon yellow"><Zap /></span><div><strong>{xp}</strong><span>Total XP</span></div></div>
          <div className="panel stat-card"><span className="stat-icon orange"><Flame /></span><div><strong>{streak}</strong><span>Current day streak</span></div></div>
          <div className="panel stat-card"><span className="stat-icon purple"><Check /></span><div><strong>{state.checkins.length}</strong><span>Total check-ins</span></div></div>
        </div>

        <section className="journey-section">
          <div className="section-heading"><h2>The road to legendary</h2><span className="muted small">{level.remaining} XP to next level</span></div>
          <div className="panel rank-progress">
            <div className="xp-summary"><strong>Level {level.level} · {level.rank.name}</strong><span>{level.current} / 100 XP</span></div>
            <Progress value={level.current} label="Experience toward next level" />
            <p className="panel-note">{level.nextRank ? `${(level.nextRank.level - 1) * 100 - xp} XP until you become ${level.nextRank.name === 'Explorer' || level.nextRank.name === 'Adventurer' ? 'an' : 'a'} ${level.nextRank.name}.` : 'You’ve reached the highest rank. Keep leveling up!'}</p>
          </div>
          <div className="ranks-grid">
            {game.RANKS.map((rank, index) => {
              const reached = level.level >= rank.level;
              const current = level.rank.name === rank.name;
              const Icon = index === 5 ? Crown : index === 0 ? Sprout : index < 3 ? Star : Trophy;
              return (
                <article key={rank.name} className={`rank-card ${current ? 'current' : ''} ${reached ? 'reached' : 'locked'}`}>
                  <div className={`rank-emblem ${reached ? rank.color : 'gray'}`}><Icon size={29} /></div>
                  <span className="rank-level">LEVEL {rank.level}</span>
                  <h3>{rank.name}</h3>
                  <p>{rank.description}</p>
                  <span className="rank-status">{current ? 'Current rank' : reached ? <><Check size={14} /> Reached</> : <><Lock size={13} /> {(rank.level - 1) * 100} XP</>}</span>
                </article>
              );
            })}
          </div>
        </section>

        <section className="journey-section">
          <div className="section-heading"><h2>Achievements</h2><span className="muted small">{unlocked.length}/{game.ACHIEVEMENTS.length} unlocked</span></div>
          <div className="achievement-grid">
            {game.ACHIEVEMENTS.map((achievement) => {
              const value = achievement.value(state);
              const done = value >= achievement.target;
              return (
                <article className={`panel achievement ${done ? 'unlocked' : ''}`} key={achievement.id}>
                  <HabitIcon icon={achievement.icon} color={done ? achievement.color : 'gray'} />
                  <div className="achievement-body">
                    <div className="achievement-title"><h3>{achievement.name}</h3>{done ? <span className="unlocked-label"><Check size={14} /> Unlocked</span> : <Lock size={15} aria-label="Locked" />}</div>
                    <p>{achievement.description}</p>
                    <div className="achievement-progress"><Progress value={Math.min(value, achievement.target)} max={achievement.target} label={`${achievement.name} progress`} className="thin" /><span>{Math.min(value, achievement.target)}/{achievement.target}</span></div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <div className="journey-bottom">
          <section className="panel">
            <div className="section-heading"><h2>Last 28 days</h2><span className="muted small">Best streak: {best} {best === 1 ? 'day' : 'days'}</span></div>
            <div className="activity-grid">
              {activity.map((day) => {
                const count = state.checkins.filter((entry) => entry.date === day).length;
                return <div key={day} className={`activity-cell intensity-${Math.min(count, 4)} ${day === today ? 'today' : ''}`} title={`${game.formatDate(day)}: ${count} check-ins`} aria-label={`${game.formatDate(day)}: ${count} check-ins`} role="img">{game.parseDate(day).getDate()}</div>;
              })}
            </div>
            <div className="activity-legend"><span>{game.formatDate(activity[0], { month: 'short', day: 'numeric' })} – {game.formatDate(today, { month: 'short', day: 'numeric' })}</span><div>Less <i className="intensity-0" /><i className="intensity-1" /><i className="intensity-2" /><i className="intensity-4" /> More</div></div>
          </section>
          <section className="panel rules">
            <div className="section-heading"><h2>How to play</h2><Info size={19} /></div>
            <ul>
              <li><span className="rule-icon yellow"><Zap size={18} /></span><p><strong>Check in once a day</strong>Earn 10, 20, or 30 XP depending on the habit’s difficulty. Every 100 XP earns a new level.</p></li>
              <li><span className="rule-icon orange"><Flame size={18} /></span><p><strong>Build a streak</strong>Complete at least one habit each day. Each habit also earns +2 bonus XP per previous consecutive scheduled completion, up to +10 XP.</p></li>
              <li><span className="rule-icon green"><RotateCcw size={18} /></span><p><strong>Made a mistake?</strong>Undo any of today’s check-ins to remove its XP. Your habits reset at local midnight.</p></li>
            </ul>
          </section>
        </div>
      </>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#/today"><span className="brand-mark"><Sprout size={29} strokeWidth={2.6} /></span>sprout<span className="brand-dot">.</span></a>
        <div className="nav-caption">YOUR ADVENTURE</div>
        <nav aria-label="Main navigation">
          {pages.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#/${id}`} className={`nav-link ${page === id ? 'active' : ''}`} aria-current={page === id ? 'page' : undefined}><Icon size={21} /><span>{label}</span>{id === 'today' && dailyHabits.length - completedCount > 0 && <span className="nav-count">{dailyHabits.length - completedCount}</span>}</a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><span>🌱</span><strong>Grow at your own pace</strong><p>You don’t have to be perfect. Just keep showing up.</p></div>
          <button className="nav-link settings-link" onClick={openSettings}><Settings size={21} /><span>Settings</span></button>
          <button className="profile" onClick={openSettings} aria-label="Edit profile">
            <span className="avatar">{state.name.slice(0, 1).toUpperCase()}</span>
            <span><strong>{state.name}</strong><small>Level {level.level} · {level.rank.name}</small></span>
            <Pencil size={15} />
          </button>
        </div>
      </aside>

      <div className="content-shell">
        <header className="topbar">
          <a className="brand mobile-brand" href="#/today"><span className="brand-mark"><Sprout size={23} /></span>sprout<span className="brand-dot">.</span></a>
          <span className="topbar-label">{pages.find((item) => item.id === page)?.label}</span>
          <div className="top-stats">
            <a href="#/journey" className="top-stat orange-text" aria-label={`${streak} day streak`}><Flame size={20} fill="currentColor" /> {streak}</a>
            <a href="#/journey" className="top-stat gold-text" aria-label={`${xp} total XP`}><Zap size={20} fill="currentColor" /> {xp} <span className="xp-unit">XP</span></a>
            <a href="#/journey" className="top-stat green-text" aria-label={`Level ${level.level}`}><Shield size={19} /> <span>Lvl {level.level}</span></a>
            <button className="avatar top-avatar" onClick={openSettings} aria-label="Open settings">{state.name.slice(0, 1).toUpperCase()}</button>
          </div>
        </header>
        <main>
          {storageError && <div className="storage-error" role="alert">{storageError} <button className="text-button" onClick={openSettings}>Open settings</button></div>}
          {page === 'today' && renderToday()}
          {page === 'habits' && renderHabits()}
          {page === 'journey' && renderJourney()}
          <footer>Made for the little steps. <span>✦</span> One day at a time.</footer>
        </main>
      </div>

      {modal?.type === 'habit' && <HabitForm habit={modal.habit} state={state} onSave={saveHabit} onClose={close} />}
      {modal?.type === 'settings' && (
        <SettingsForm state={state} onClose={close} onExport={exportBackup}
          onName={(name) => { if (commit((s) => ({ ...s, name }))) { close(); notify('Display name saved.'); } }}
          onImport={(data) => setModal({ type: 'import', data })}
          onReset={() => setModal({ type: 'reset' })} />
      )}
      {modal && ['delete', 'reset', 'import'].includes(modal.type) && (
        <Modal title={modal.type === 'delete' ? 'Delete this habit?' : modal.type === 'reset' ? 'Reset all data?' : 'Restore this backup?'} onClose={close}>
          <p className="confirm-text">
            {modal.type === 'delete' && <>“{modal.habit.name}” will be removed from your habits. Your previously earned XP and overall daily streak history will be kept.</>}
            {modal.type === 'reset' && 'This permanently removes all your habits, check-ins, XP, and achievements from this browser. Export a backup first if you want to keep them.'}
            {modal.type === 'import' && `This backup contains ${modal.data.habits.length} habits and ${modal.data.checkins.length} check-ins. Restoring it will replace the data currently in this browser.`}
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={close}>Cancel</button>
            <button className={`button ${modal.type === 'import' ? 'primary' : 'danger'}`} onClick={() => {
              let result;
              if (modal.type === 'delete') result = commit((s) => game.deleteHabit(s, modal.habit.id));
              if (modal.type === 'reset') result = commit(() => game.initialState(game.dateKey(), false), true);
              if (modal.type === 'import') result = commit(() => modal.data, true);
              if (result) {
                notify(modal.type === 'delete' ? 'Habit deleted. Your earned XP is safe.' : modal.type === 'reset' ? 'All data reset. A fresh start awaits!' : 'Backup restored.', 'neutral');
                close();
              }
            }}>{modal.type === 'delete' ? 'Delete habit' : modal.type === 'reset' ? 'Reset all data' : 'Restore backup'}</button>
          </div>
        </Modal>
      )}

      <div className="toast-region" role="status" aria-live="polite">
        {toast && <div className={`toast ${toast.type}`} key={toast.id}><span className="toast-icon">{toast.type === 'error' ? <Info size={19} /> : <Sparkles size={19} />}</span><span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17} /></button></div>}
      </div>
      {confetti > 0 && <div className="confetti" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#78c447', '#ffc943', '#f18d68', '#9b80df', '#55b7d9'][i % 5], animationDelay: `${(i % 7) * 0.06}s`, transform: `rotate(${i * 29}deg)` }} />)}</div>}
    </div>
  );
}
