import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const FAKE_PIN = '00000-XX-000';

const VIEWPORTS = [
  { name: '320', width: 320, height: 568 },
  { name: 'landscape', width: 667, height: 375 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
  { name: '2560', width: 2560, height: 1440 },
] as const;

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots');

function buildFakeFoundPayload() {
  return {
    state: 'found',
    message: 'Mocked attendance record retrieved.',
    record: {
      pin: FAKE_PIN,
      studentName: 'TEST STUDENT',
      collegeCode: '000',
      branchCode: 'XX',
      scheme: 'C24',
      semester: '4SEM',
      overallPercentage: 82.5,
      totalWorkingDays: 80,
      attendedDays: 66,
      absentDays: 14,
      status: 'Safe (75% and above)',
      lastUpdated: '2026-12-20 10:00',
      monthly: [
        { month: 'Nov 2026', workingDays: 40, attendedDays: 32, percentage: 80 },
        { month: 'Dec 2026', workingDays: 40, attendedDays: 34, percentage: 85 },
      ],
      daily: [
        { date: '2026-12-20', day: 'Sun', status: 'Holiday' },
        { date: '2026-12-19', day: 'Sat', status: 'Present' },
        { date: '2026-12-18', day: 'Fri', status: 'Absent' },
      ],
    },
  };
}

async function assertNoOverflowOrNavOverlap(page: Page) {
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const h1 = document.querySelector('h1');
    const bottomNav = document.querySelector('nav[aria-label="Mobile Bottom Navigation"]');
    const sideRail = document.querySelector('aside[aria-label="Tablet Navigation"]');
    const sideBar = document.querySelector('aside[aria-label="Desktop Navigation"]');
    const main = document.querySelector('main');

    const h1Rect = h1?.getBoundingClientRect() ?? null;
    const mainRect = main?.getBoundingClientRect() ?? null;
    const bottomNavRect = bottomNav ? bottomNav.getBoundingClientRect() : null;
    const sideNavRect =
      sideRail && getComputedStyle(sideRail).display !== 'none'
        ? sideRail.getBoundingClientRect()
        : sideBar && getComputedStyle(sideBar).display !== 'none'
          ? sideBar.getBoundingClientRect()
          : null;

    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      h1Clipped: h1Rect ? h1Rect.right > doc.clientWidth + 1 || h1Rect.left < -1 : false,
      mainUnderSideNav:
        mainRect && sideNavRect ? mainRect.left < sideNavRect.right - 1 : false,
      bottomNavVisible: Boolean(bottomNavRect && bottomNavRect.height > 0),
    };
  });

  expect(metrics.scrollWidth, 'Horizontal overflow detected').toBeLessThanOrEqual(
    metrics.clientWidth
  );
  expect(metrics.h1Clipped, 'Main heading is horizontally clipped').toBe(false);
  expect(metrics.mainUnderSideNav, 'Main content overlaps side navigation').toBe(false);
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => {
    window.localStorage.setItem('theme', t);
  }, theme);
}

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

for (const theme of ['light', 'dark'] as const) {
  for (const vp of VIEWPORTS) {
    test(`Responsive & layout check (${theme}, ${vp.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setTheme(page, theme);

      await page.route('**/api/attendance/lookup', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(buildFakeFoundPayload()),
        });
      });

      const browserName = testInfo.project.name;

      // 1. Home
      await page.goto('/', { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toBeVisible();
      await assertNoOverflowOrNavOverlap(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${browserName}-${vp.name}-home-${theme}.png`),
      });

      // 2. Attendance (input state)
      await page.goto('/attendance', { waitUntil: 'networkidle' });
      await expect(page.locator('#poly-pin')).toBeVisible();
      await assertNoOverflowOrNavOverlap(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${browserName}-${vp.name}-attendance-${theme}.png`),
      });

      // 3. Results (mocked lookup with fake PIN)
      await page.locator('#poly-pin').click();
      await page.locator('#poly-pin').fill(FAKE_PIN);
      await expect(page.locator('#poly-pin')).toHaveValue(FAKE_PIN);
      await page.click('button[type="submit"]');
      await expect(page.getByText('TEST STUDENT')).toBeVisible();
      await assertNoOverflowOrNavOverlap(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${browserName}-${vp.name}-results-${theme}.png`),
      });

      // 4. Privacy
      await page.goto('/privacy', { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toBeVisible();
      await assertNoOverflowOrNavOverlap(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${browserName}-${vp.name}-privacy-${theme}.png`),
      });
    });
  }
}

test('Interactive flows: PIN validation, API states, and Share fallback', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });

  // 1. PIN validation
  await page.goto('/attendance', { waitUntil: 'networkidle' });
  await page.locator('#poly-pin').click();
  await page.locator('#poly-pin').fill('12345');
  await expect(page.locator('#poly-pin')).toHaveValue('12345');
  await page.click('button[type="submit"]');
  await expect(page.locator('#pin-inline-error')).toBeVisible();

  // 3. Mocked API states: not_found -> source_unavailable -> offline -> found + share fallback
  let mode: 'not_found' | 'source_unavailable' | 'found' = 'not_found';
  await page.route('**/api/attendance/lookup', async (route) => {
    if (mode === 'not_found') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          state: 'not_found',
          message: 'No attendance record found for fake PIN.',
        }),
      });
      return;
    }
    if (mode === 'source_unavailable') {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({
          state: 'source_unavailable',
          message: 'Mocked source unavailable.',
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(buildFakeFoundPayload()),
    });
  });

  await page.fill('#poly-pin', FAKE_PIN);
  await page.click('button[type="submit"]');
  await expect(page.getByText('Student Record Not Found')).toBeVisible();

  mode = 'source_unavailable';
  await page.fill('#poly-pin', FAKE_PIN);
  await page.click('button[type="submit"]');
  await expect(page.getByText('Attendance Source Unavailable')).toBeVisible();

  // Offline state
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText('You Are Offline')).toBeVisible();
  await context.setOffline(false);

  // Found + Share Text fallback (clipboard) with PIN hidden by default
  mode = 'found';
  await page.addInitScript(() => {
    // Force clipboard fallback by removing navigator.share
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          (window as unknown as { __copiedText?: string }).__copiedText = text;
        },
      },
      configurable: true,
    });
  });
  await page.goto('/attendance', { waitUntil: 'networkidle' });
  await page.locator('#poly-pin').fill(FAKE_PIN);
  await expect(page.locator('#poly-pin')).toHaveValue(FAKE_PIN);
  await page.click('button[type="submit"]');
  await expect(page.getByText('TEST STUDENT')).toBeVisible();

  await page.getByRole('button', { name: 'Share Text' }).click();
  await expect(page.getByText('Summary copied to clipboard.')).toBeVisible();
  const copied = await page.evaluate(
    () => (window as unknown as { __copiedText?: string }).__copiedText ?? ''
  );
  expect(copied).toContain('00•••-XX-•••');
  expect(copied).not.toContain(FAKE_PIN);
});

test('Attendance Calendar Heatmap renders at 320, 768, 1440px and hides when daily is absent', async ({
  page,
}) => {
  let includeDaily = true;
  await page.route('**/api/attendance/lookup', async (route) => {
    const payload = buildFakeFoundPayload();
    if (!includeDaily) {
      // @ts-expect-error testing totals-only payload without daily array
      delete payload.record.daily;
    } else {
      payload.record.daily = [
        { date: '2026-12-14', day: 'Mon', status: 'Present' },
        { date: '2026-12-15', day: 'Tue', status: 'Present' },
        { date: '2026-12-16', day: 'Wed', status: 'Holiday' },
        { date: '2026-12-17', day: 'Thu', status: 'Present' },
        { date: '2026-12-18', day: 'Fri', status: 'Absent' },
        { date: '2026-12-19', day: 'Sat', status: 'Present' },
      ];
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(payload),
    });
  });

  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/attendance', { waitUntil: 'networkidle' });
    await page.locator('#poly-pin').click();
    await page.locator('#poly-pin').fill(FAKE_PIN);
    await expect(page.locator('#poly-pin')).toHaveValue(FAKE_PIN);
    await page.click('button[type="submit"]');
    await expect(page.getByText('TEST STUDENT')).toBeVisible();

    const calendar = page.getByRole('region', { name: 'Attendance Calendar Heatmap' });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByText('4 days present this semester')).toBeVisible();

    const summaryChart = page.getByRole('region', { name: 'Student Attendance Summary' });
    await expect(summaryChart).toBeVisible();
    await expect(summaryChart.getByRole('img', { name: '3D stage attendance bar chart' })).toBeVisible();
    await expect(summaryChart.getByText('82.5%')).toBeVisible();
    await expect(summaryChart.getByRole('tab', { name: '3D Bars' })).toBeVisible();
    await expect(summaryChart.getByRole('tab', { name: 'Donut' })).toBeVisible();
    await expect(summaryChart.getByRole('tab', { name: 'Trend' })).toBeVisible();
    await expect(summaryChart.getByRole('button', { name: 'Save chart' })).toBeVisible();

    // Switch between Donut, Trend, and back to 3D Bars
    await summaryChart.getByRole('tab', { name: 'Donut' }).click();
    await expect(summaryChart.getByRole('img', { name: 'Attendance status share donut chart' })).toBeVisible();
    await summaryChart.getByRole('tab', { name: 'Trend' }).click();
    await expect(summaryChart.getByRole('img', { name: 'Cumulative attendance trend chart' })).toBeVisible();
    await summaryChart.getByRole('tab', { name: '3D Bars' }).click();

    // Tap/click a 3D bar to highlight it and list its dates
    await summaryChart.getByRole('button', { name: /Dec 2026 Absent:/ }).click();
    await expect(summaryChart.getByText('Dec 2026 — Absent')).toBeVisible();
    await expect(summaryChart.getByText('2026-12-18', { exact: true })).toBeVisible();
    await summaryChart.getByRole('button', { name: 'Clear' }).click();

    // Tap/click a square to verify interactive detail readout
    await calendar.getByRole('button', { name: '2026-12-18 (Fri): Absent' }).click();
    await expect(calendar.getByText('2026-12-18')).toBeVisible();

    await assertNoOverflowOrNavOverlap(page);
  }

  // Totals-only response hides the calendar
  includeDaily = false;
  await page.goto('/attendance', { waitUntil: 'networkidle' });
  await page.locator('#poly-pin').fill(FAKE_PIN);
  await page.click('button[type="submit"]');
  await expect(page.getByText('TEST STUDENT')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Attendance Calendar Heatmap' })).toHaveCount(0);
});

test('Fixed sidebar and non-clipped right content while scrolling at 390px, 900px, and 1440px', async ({
  page,
}) => {
  await page.route('**/api/attendance/lookup', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(buildFakeFoundPayload()),
    });
  });

  for (const width of [390, 900, 1440]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/attendance', { waitUntil: 'networkidle' });
    await page.locator('#poly-pin').click();
    await page.locator('#poly-pin').fill(FAKE_PIN);
    await expect(page.locator('#poly-pin')).toHaveValue(FAKE_PIN);
    await page.click('button[type="submit"]');
    await expect(page.getByText('TEST STUDENT')).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 450));
    await page.waitForTimeout(100);

    const layout = await page.evaluate(() => {
      const doc = document.documentElement;
      const main = document.querySelector('main');
      const sideRail = document.querySelector('aside[aria-label="Tablet Navigation"]');
      const sideBar = document.querySelector('aside[aria-label="Desktop Navigation"]');
      const bottomNav = document.querySelector('nav[aria-label="Mobile Bottom Navigation"]');

      const activeSide =
        sideRail && getComputedStyle(sideRail).display !== 'none'
          ? sideRail
          : sideBar && getComputedStyle(sideBar).display !== 'none'
            ? sideBar
            : null;

      const sideRect = activeSide ? activeSide.getBoundingClientRect() : null;
      const mainRect = main ? main.getBoundingClientRect() : null;
      const sections = Array.from(document.querySelectorAll('main > section, main section'));
      const clippedRight = sections.some((el) => el.getBoundingClientRect().right > doc.clientWidth + 1);

      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        sideTop: sideRect ? sideRect.top : null,
        sideHeight: sideRect ? sideRect.height : null,
        sideRight: sideRect ? sideRect.right : null,
        mainLeft: mainRect ? mainRect.left : null,
        clippedRight,
        bottomNavVisible:
          bottomNav ? getComputedStyle(bottomNav).display !== 'none' : false,
      };
    });

    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
    expect(layout.clippedRight).toBe(false);

    if (width === 390) {
      expect(layout.bottomNavVisible).toBe(true);
      expect(layout.sideTop).toBeNull();
    } else {
      expect(layout.sideTop).toBe(0);
      expect(layout.sideHeight).toBeGreaterThanOrEqual(699);
      expect(layout.mainLeft!).toBeGreaterThanOrEqual(layout.sideRight! - 1);
    }
  }
});

test('Interactive Days Absent card, single-column full-width layout, and no overflow at 390px, 1280px, and 1920px', async ({
  page,
}) => {
  await page.route('**/api/attendance/lookup', async (route) => {
    const payload = buildFakeFoundPayload();
    payload.record.absentDays = 8;
    payload.record.monthly = [
      { month: 'Nov 2026', workingDays: 6, attendedDays: 4, absentDays: 2, halfPresentDays: 0, errorDays: 0, percentage: 66.67 },
      { month: 'Dec 2026', workingDays: 20, attendedDays: 14, absentDays: 3, halfPresentDays: 0, errorDays: 3, percentage: 70 },
    ] as unknown as typeof payload.record.monthly;
    payload.record.daily = [
      { date: '2026-12-14', day: 'Mon', status: 'Present' },
      { date: '2026-12-15', day: 'Tue', status: 'Absent' },
      { date: '2026-12-16', day: 'Wed', status: 'Error' },
      { date: '2026-12-17', day: 'Thu', status: 'Error' },
      { date: '2026-12-18', day: 'Fri', status: 'Absent' },
      { date: '2026-12-19', day: 'Sat', status: 'Error' },
    ];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(payload),
    });
  });

  // Fresh visitor gets light mode by default
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/attendance', { waitUntil: 'networkidle' });
  const isDarkByDefault = await page.evaluate(() =>
    document.documentElement.classList.contains('dark')
  );
  expect(isDarkByDefault).toBe(false);

  for (const width of [390, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/attendance', { waitUntil: 'networkidle' });
    await page.locator('#poly-pin').fill(FAKE_PIN);
    await page.click('button[type="submit"]');
    await expect(page.getByText('TEST STUDENT')).toBeVisible();

    const errorBtn = page.getByRole('button', { name: 'Error 3' });
    const absentBtn = page.getByRole('button', { name: 'Absent 5' });
    await expect(absentBtn).toBeVisible();
    await expect(errorBtn).toBeVisible();

    // Tap Error 3 -> shows message & dates, highlights in calendar, tap again clears
    await errorBtn.click();
    await expect(
      page.getByText("Recorded as an error and counted as absent in SBTET's summary. Please check with your college.")
    ).toBeVisible();
    await expect(page.getByText('2026-12-16', { exact: true })).toBeVisible();
    await errorBtn.click();
    await expect(
      page.getByText("Recorded as an error and counted as absent in SBTET's summary. Please check with your college.")
    ).toHaveCount(0);

    const m = await page.evaluate(() => {
      const doc = document.documentElement;
      const side = document.querySelector('aside[aria-label="Desktop Navigation"]');
      const sRect = side ? side.getBoundingClientRect() : null;
      const pinCard = document.querySelector('h1')?.closest('section')?.getBoundingClientRect();
      const studentCard = document.querySelector('h2')?.closest('section')?.getBoundingClientRect();
      const calRect = document
        .querySelector('section[aria-label="Attendance Calendar Heatmap"]')
        ?.getBoundingClientRect();
      const shareSection = Array.from(document.querySelectorAll('main section')).find((s) =>
        s.textContent?.includes('Share Result')
      )?.getBoundingClientRect();
      const chartRect = document
        .querySelector('section[aria-label="Student Attendance Summary"]')
        ?.getBoundingClientRect();
      const mainRect = document.querySelector('main')?.getBoundingClientRect();
      const sections = Array.from(document.querySelectorAll('main section'));
      const clippedRight = sections.some((el) => el.getBoundingClientRect().right > doc.clientWidth + 1);
      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        clippedRight,
        mainWidth: mainRect?.width ?? 0,
        sideLeft: sRect ? sRect.left : null,
        sideRight: sRect ? sRect.right : null,
        pinTop: pinCard?.top ?? 0,
        studentTop: studentCard?.top ?? 0,
        calTop: calRect?.top ?? 0,
        calWidth: calRect?.width ?? 0,
        shareTop: shareSection?.top ?? 0,
        chartTop: chartRect?.top ?? 0,
        chartWidth: chartRect?.width ?? 0,
      };
    });

    expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth);
    expect(m.clippedRight).toBe(false);
    expect(m.studentTop).toBeGreaterThan(m.pinTop);
    expect(m.shareTop).toBeGreaterThan(m.calTop);
    expect(m.chartTop).toBeGreaterThan(m.shareTop);
    expect(Math.abs(m.calWidth - m.chartWidth)).toBeLessThanOrEqual(2);

    if (width >= 1280) {
      expect(m.sideLeft).toBe(0);
      expect(m.sideRight).toBe(240);
      expect(m.mainWidth).toBeLessThanOrEqual(1200);
      // Desktop calendar squares should be ~40px (h-10 w-10)
      const sqWidth = await page
        .getByRole('region', { name: 'Attendance Calendar Heatmap' })
        .getByRole('button', { name: /2026-12-14/ })
        .evaluate((el) => el.getBoundingClientRect().width);
      expect(sqWidth).toBeGreaterThanOrEqual(38);
    }
  }
});
