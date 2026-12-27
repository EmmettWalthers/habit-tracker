import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://localhost:5173';
const executablePath = process.env.CHROME_PATH || [
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(existsSync);
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });

async function run(name, viewport) {
  const context = await browser.newContext({
    viewport, timezoneId: 'America/Toronto', acceptDownloads: true,
    isMobile: name === 'mobile', hasTouch: name === 'mobile',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.clock.install({ time: new Date('2026-12-26T12:00:00-05:00') });

  const nav = (label) => page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: label });
  const dialog = () => page.getByRole('dialog');
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('sprout-habit-tracker-v1')));
  const xp = async (value) => {
    await page.locator('.top-stats').getByRole('link', { name: `${value} total XP`, exact: true }).waitFor();
  };
  const noOverflow = async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `${name}: horizontal overflow of ${overflow}px on ${page.url()}`);
  };

  await page.goto(base);
  await page.getByRole('heading', { name: /Hey, Explorer/ }).waitFor();
  await xp(0);
  await noOverflow();

  // Create a habit, including validation.
  await page.getByRole('button', { name: 'New habit', exact: true }).click();
  await dialog().getByRole('button', { name: 'Create habit' }).click();
  await dialog().getByRole('alert').filter({ hasText: 'Give your habit a name.' }).waitFor();
  await dialog().getByLabel('Habit name').fill('Practice guitar');
  await dialog().getByLabel(/Description/).fill('Learn a new song.');
  await dialog().getByRole('button', { name: /Hard/ }).click();
  await dialog().getByLabel('Category').selectOption('Growth');
  await dialog().getByRole('button', { name: 'Icon: music' }).click();
  await dialog().getByRole('button', { name: 'Color: pink' }).click();
  await noOverflow();
  await dialog().getByRole('button', { name: 'Create habit' }).click();
  await dialog().waitFor({ state: 'hidden' });

  await page.getByRole('button', { name: 'Complete Practice guitar', exact: true }).click();
  await xp(30);
  await page.getByRole('button', { name: 'Undo check-in for Practice guitar' }).click();
  await xp(0);
  await page.getByRole('button', { name: 'Complete Practice guitar', exact: true }).click();
  for (const habit of ['Drink a glass of water', 'Read for 15 minutes', 'Get moving', 'Take five mindful breaths']) {
    await page.getByRole('button', { name: `Complete ${habit}`, exact: true }).click();
  }
  await xp(100);
  await page.getByRole('heading', { name: /You did it/ }).waitFor();
  assert.equal((await stored()).checkins.length, 5);

  await page.getByRole('button', { name: 'To do', exact: true }).click();
  await page.getByRole('heading', { name: 'All done for today!' }).waitFor();
  await page.getByRole('button', { name: 'Show all habits' }).click();
  await page.getByLabel('Filter by category').selectOption('Growth');
  assert.equal(await page.getByTestId('daily-habit').count(), 1);
  await page.getByLabel('Filter by category').selectOption('All');

  await page.reload();
  await xp(100);
  await page.getByRole('button', { name: 'Undo check-in for Practice guitar' }).waitFor();

  await nav('My journey').click();
  await page.getByRole('main').getByText('Level 2 · Sprout', { exact: true }).waitFor();
  assert.equal(await page.locator('.achievement.unlocked').count(), 3);
  await noOverflow();

  // Edit, archive, restore, and delete.
  await nav('My habits').click();
  await page.getByRole('button', { name: 'Edit Practice guitar' }).click();
  await dialog().getByLabel('Habit name').fill('Practice piano');
  await dialog().getByRole('button', { name: /Easy/ }).click();
  await dialog().getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('heading', { name: 'Practice piano' }).waitFor();
  await xp(100);
  await noOverflow();

  await page.getByRole('button', { name: 'Archive Practice piano' }).click();
  await nav('Today').click();
  assert.equal(await page.getByRole('heading', { name: 'Practice piano' }).count(), 0);
  await nav('My habits').click();
  await page.getByRole('button', { name: /Archived/ }).click();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await page.getByRole('button', { name: /Active \(/ }).click();
  await page.getByRole('heading', { name: 'Practice piano' }).waitFor();

  await page.getByLabel('Search habits').fill('piano');
  assert.equal(await page.getByTestId('managed-habit').count(), 1);
  await page.getByLabel('Search habits').fill('');

  // Advance to the next local day and verify streak bonuses.
  await page.clock.setSystemTime(new Date('2026-12-27T12:00:00-05:00'));
  await page.reload();
  await nav('Today').click();
  await page.getByRole('button', { name: 'Complete Practice piano', exact: true }).click();
  await xp(112);
  await page.locator('.top-stats').getByRole('link', { name: '2 day streak', exact: true }).waitFor();
  await page.getByRole('button', { name: /Saturday, December 26: 5 check-ins/ }).click();
  await page.locator('.history-detail').getByText('5 check-ins · 100 XP earned').waitFor();

  // A habit scheduled only for another weekday should not appear today.
  await page.getByRole('button', { name: 'New habit', exact: true }).click();
  await dialog().getByLabel('Habit name').fill('Monday planning');
  await dialog().getByRole('button', { name: 'Weekdays', exact: true }).click();
  for (const day of ['Tuesday', 'Wednesday', 'Thursday', 'Friday']) {
    await dialog().getByRole('button', { name: day, exact: true }).click();
  }
  await dialog().getByRole('button', { name: 'Create habit' }).click();
  await dialog().waitFor({ state: 'hidden' });
  assert.equal(await page.getByRole('heading', { name: 'Monday planning' }).count(), 0);

  await nav('My habits').click();
  await page.getByRole('button', { name: 'Delete Practice piano' }).click();
  await dialog().getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('heading', { name: 'Practice piano' }).waitFor();
  await page.getByRole('button', { name: 'Delete Practice piano' }).click();
  await dialog().getByRole('button', { name: 'Delete habit' }).click();
  await page.getByRole('heading', { name: 'Practice piano' }).waitFor({ state: 'hidden' });
  await xp(112);

  // Profile settings and backup round trip.
  await page.getByRole('button', { name: 'Open settings' }).click();
  await dialog().getByLabel('Display name').fill('Robin');
  await dialog().getByRole('button', { name: 'Save name' }).click();
  await nav('Today').click();
  await page.reload();
  await page.getByRole('heading', { name: /Hey, Robin/ }).waitFor();

  await page.getByRole('button', { name: 'Open settings' }).click();
  const downloadPromise = page.waitForEvent('download');
  await dialog().getByRole('button', { name: 'Export backup' }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const backup = Buffer.concat(chunks);
  assert.equal(JSON.parse(backup).name, 'Robin');

  await dialog().getByLabel('Import backup file').setInputFiles({
    name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('invalid'),
  });
  await dialog().getByRole('alert').waitFor();

  await dialog().getByRole('button', { name: 'Reset all data' }).click();
  await dialog().getByRole('button', { name: 'Reset all data' }).click();
  await xp(0);
  await page.getByRole('heading', { name: 'A fresh patch of garden' }).waitFor();
  await page.reload();
  await xp(0);

  await page.getByRole('button', { name: 'Open settings' }).click();
  await dialog().getByLabel('Import backup file').setInputFiles({
    name: 'backup.json', mimeType: 'application/json', buffer: backup,
  });
  await dialog().getByRole('button', { name: 'Restore backup' }).click();
  await xp(112);
  await page.reload();
  await xp(112);

  await page.clock.setSystemTime(new Date('2026-12-29T12:00:00-05:00'));
  await page.reload();
  await page.locator('.top-stats').getByRole('link', { name: '0 day streak', exact: true }).waitFor();
  await nav('My journey').click();
  await page.getByRole('heading', { name: 'My journey', exact: true }).waitFor();
  await noOverflow();

  assert.deepEqual(errors, []);
  console.log(`${name}: end-to-end checks passed`);
  await context.close();
}

try {
  await run('desktop', { width: 1440, height: 1000 });
  await run('mobile', { width: 390, height: 844 });
} finally {
  await browser.close();
}
