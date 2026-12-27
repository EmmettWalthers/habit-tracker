# Sprout — Habit Tracker

A playful habit-tracking website built with React and Vite. Create habits, check in each day, earn XP, build streaks, and unlock levels, ranks, and achievements.

## Run locally

Requires Node.js 22 or newer.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build, run `npm run build`; `npm run preview` serves that build.

## Features

- Create, edit, search, archive, restore, and delete habits.
- Customize each habit's icon, color, category, difficulty, and scheduled weekdays.
- Check in once per habit per day, with the option to undo today's check-in.
- Earn 10, 20, or 30 XP based on difficulty, plus up to 10 bonus XP for continuing a habit's streak.
- Gain a level every 100 XP and progress through six ranks, from Seedling to Legend.
- Track overall daily streaks and individual habit streaks. An overall streak requires at least one check-in per day. Individual habits skip unscheduled days.
- View daily quests, recent history, a 28-day activity calendar, and eight achievements.

The app starts with four editable example habits and zero XP.

## Data and privacy

No account or paid service is required. Data is saved automatically in the current browser's local storage and is not synced between devices. Settings lets you change your display name, export or import a JSON backup, and reset all data.

Deleting a habit preserves previously earned XP and overall daily streak history. Days follow the device's local time zone.

## Tests

```sh
npm test
npm run build
```

For browser tests, start the development server on port 5173, then run `npm run test:e2e` in another terminal. These tests use installed Google Chrome or Chromium; set `CHROME_PATH` to specify another executable and `BASE_URL` to test a different server.
