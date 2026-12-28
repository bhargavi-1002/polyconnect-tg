import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAttendanceEstimate,
  calculateWhatIfProjection,
} from '../attendance/calculator.ts';
import { calculateBunkPlan } from '../attendance/bunk-planner.ts';
import { getAttendanceStatus } from '../attendance/config.ts';
import { formatSbtetPinInput, maskPin } from '../attendance/pin.ts';
import { checkAttendanceRateLimit } from '../attendance/rate-limit.ts';
import {
  getAbsentBreakdownNote,
  mapSbtetToAttendanceRecord,
  parseSbtetRawPayload,
} from '../attendance/sbtet.ts';

const PIN_REGEX = /^([0-9]{2})([0-9]{3})-([A-Z]{2,4})-([0-9]{3})$/;

test('Attendance calculator boundary and error cases', () => {
  const full = calculateAttendanceEstimate({ workingDays: 40, attendedDays: 40 });
  assert.equal(full.valid, true);
  assert.equal(full.percentage, 100);
  assert.equal(full.bracket, 'normal');

  const exact75 = calculateAttendanceEstimate({ workingDays: 100, attendedDays: 75 });
  assert.equal(exact75.percentage, 75);
  assert.equal(exact75.bracket, 'normal');
  assert.equal(exact75.additionalDaysNeeded, 0);

  const cond70 = calculateAttendanceEstimate({ workingDays: 100, attendedDays: 70 });
  assert.equal(cond70.bracket, 'condonation');
  assert.equal(cond70.additionalDaysNeeded, 20);

  const exact65 = calculateAttendanceEstimate({ workingDays: 100, attendedDays: 65 });
  assert.equal(exact65.bracket, 'condonation');

  const det64 = calculateAttendanceEstimate({ workingDays: 100, attendedDays: 64 });
  assert.equal(det64.bracket, 'detained');

  const zeroAtt = calculateAttendanceEstimate({ workingDays: 40, attendedDays: 0 });
  assert.equal(zeroAtt.valid, true);
  assert.equal(zeroAtt.percentage, 0);

  assert.equal(calculateAttendanceEstimate({ workingDays: 0, attendedDays: 0 }).valid, false);
  assert.equal(calculateAttendanceEstimate({ workingDays: 20, attendedDays: 25 }).valid, false);
  assert.equal(calculateAttendanceEstimate({ workingDays: -5, attendedDays: 2 }).valid, false);
});

test('PIN validation regex matches SBTET format', () => {
  assert.equal(PIN_REGEX.test('24001-CS-001'), true);
  assert.equal(PIN_REGEX.test('21601-ECE-045'), true);
  assert.equal(PIN_REGEX.test('12345'), false);
  assert.equal(PIN_REGEX.test(''), false);
});

test('Attendance rate limiter enforces max requests per window', () => {
  const key = `test-ip-${Date.now()}`;
  for (let i = 0; i < 20; i++) {
    assert.equal(checkAttendanceRateLimit(key).allowed, true);
  }
  const blocked = checkAttendanceRateLimit(key);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test('SBTET raw payload parser handles double-encoded JSON and invalid inputs', () => {
  const doubleEncoded = JSON.stringify({
    Table: [{ Pin: '24001-CS-001', WorkingDays: 26, NumberOfDaysPresent: 21, Percentage: 80.77 }],
    Table1: [],
  });
  const parsed = parseSbtetRawPayload(doubleEncoded);
  assert.ok(parsed);
  assert.equal(parsed.Table?.length, 1);

  assert.equal(parseSbtetRawPayload('not-json'), null);
  assert.equal(parseSbtetRawPayload({ foo: 'bar' }), null);
});

test('SBTET mapper extracts summary, monthly, and daily attendance and handles not_found', () => {
  const empty = mapSbtetToAttendanceRecord('99999-CS-999', { Table: [], Table1: [] });
  assert.equal(empty, null);

  const mapped = mapSbtetToAttendanceRecord('24001-CS-001', {
    Table: [
      {
        Pin: '24001-CS-001',
        Name: 'TEST STUDENT',
        CollegeCode: '001',
        BranchCode: 'CS',
        Scheme: 'C24',
        Semester: '5SEM',
        WorkingDays: 4,
        NumberOfDaysPresent: 3,
        Percentage: 75,
        TotalWorkingDays: 90,
        TotalPercentage: 3.33,
        UpdatedDate: '2026-12-14T05:00:05.743',
      },
    ],
    Table1: [
      { Date: '2026-11-30T00:00:00', Status: 'A', AttendanceMonth: 'November', mnt: 11, yr: 2026 },
      { Date: '2026-12-01T00:00:00', Status: 'P', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-02T00:00:00', Status: 'H', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-03T00:00:00', Status: 'P', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-04T00:00:00', Status: 'P', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-06T00:00:00', Status: 'W', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-25T00:00:00', Status: '-', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
    ],
  });

  assert.ok(mapped);
  assert.equal(mapped.studentName, 'TEST STUDENT');
  assert.equal(mapped.overallPercentage, 75);
  assert.equal(mapped.absentDays, 1);
  assert.equal(mapped.status, 'Eligible (75% and above)');
  assert.equal(mapped.monthly?.length, 2);
  assert.equal(mapped.monthly?.[0].month, 'Nov 2026');
  assert.equal(mapped.monthly?.[0].percentage, 0);
  assert.equal(mapped.monthly?.[1].month, 'Dec 2026');
  assert.equal(mapped.monthly?.[1].percentage, 100);
  assert.equal(mapped.daily?.length, 6);
  assert.equal(mapped.daily?.[0].date, '2026-12-06');
  assert.equal(mapped.daily?.[0].status, 'Weekend');
  assert.equal(mapped.daily?.[1].date, '2026-12-04');
  assert.equal(mapped.daily?.[1].status, 'Present');

  // Error days are included in workingDays and absent breakdown note matches when sumAbsent + sumError === summaryAbsent
  const withErrors = mapSbtetToAttendanceRecord('24001-CS-001', {
    Table: [
      {
        Pin: '24001-CS-001',
        WorkingDays: 20,
        NumberOfDaysPresent: 12,
        Percentage: 60,
      },
    ],
    Table1: [
      ...Array.from({ length: 12 }, (_, i) => ({
        Date: `2026-12-${String(i + 1).padStart(2, '0')}T00:00:00`,
        Status: 'P',
        AttendanceMonth: 'December',
        mnt: 12,
        yr: 2026,
      })),
      ...Array.from({ length: 5 }, (_, i) => ({
        Date: `2026-12-${String(i + 13).padStart(2, '0')}T00:00:00`,
        Status: 'A',
        AttendanceMonth: 'December',
        mnt: 12,
        yr: 2026,
      })),
      ...Array.from({ length: 3 }, (_, i) => ({
        Date: `2026-12-${String(i + 18).padStart(2, '0')}T00:00:00`,
        Status: 'E',
        AttendanceMonth: 'December',
        mnt: 12,
        yr: 2026,
      })),
    ],
  });
  assert.ok(withErrors);
  assert.equal(withErrors.monthly?.[0].workingDays, 20);
  assert.equal(withErrors.monthly?.[0].errorDays, 3);
  assert.equal(
    getAbsentBreakdownNote(withErrors),
    '8 absent in summary = 5 absent + 3 error days'
  );

  // Half Day, Weekend, and Error mappings + non-matching & zero-error getAbsentBreakdownNote cases
  const withHalfAndMismatch = mapSbtetToAttendanceRecord('24001-CS-001', {
    Table: [
      {
        Pin: '24001-CS-001',
        WorkingDays: 10,
        NumberOfDaysPresent: 4,
        Percentage: 40,
      },
    ],
    Table1: [
      { Date: '2026-12-01T00:00:00', Status: 'P', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-02T00:00:00', Status: 'HD', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-03T00:00:00', Status: 'HALF', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-04T00:00:00', Status: 'W', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
      { Date: '2026-12-05T00:00:00', Status: 'E', AttendanceMonth: 'December', mnt: 12, yr: 2026 },
    ],
  });
  assert.ok(withHalfAndMismatch);
  assert.equal(withHalfAndMismatch.monthly?.[0].halfPresentDays, 2);
  assert.equal(withHalfAndMismatch.monthly?.[0].errorDays, 1);
  assert.equal(withHalfAndMismatch.monthly?.[0].workingDays, 4);
  assert.equal(withHalfAndMismatch.daily?.find((d) => d.date === '2026-12-02')?.status, 'Half Day');
  assert.equal(withHalfAndMismatch.daily?.find((d) => d.date === '2026-12-03')?.status, 'Half Day');
  assert.equal(withHalfAndMismatch.daily?.find((d) => d.date === '2026-12-04')?.status, 'Weekend');
  assert.equal(withHalfAndMismatch.daily?.find((d) => d.date === '2026-12-05')?.status, 'Error');
  // Mismatch (0 absent + 1 error != 6 summary absent) returns null
  assert.equal(getAbsentBreakdownNote(withHalfAndMismatch), null);
  // Zero error days returns null
  assert.equal(getAbsentBreakdownNote(mapped), null);

  // Verify each month's present + absent + halfPresent + error === workingDays, and monthly sums match summary
  for (const m of mapped.monthly ?? []) {
    assert.equal(
      m.attendedDays + (m.absentDays ?? 0) + (m.halfPresentDays ?? 0) + (m.errorDays ?? 0),
      m.workingDays
    );
  }
  const sumWorking = (mapped.monthly ?? []).reduce((a, m) => a + m.workingDays, 0);
  const sumPresent = (mapped.monthly ?? []).reduce((a, m) => a + m.attendedDays, 0);
  const sumAbsentAndError = (mapped.monthly ?? []).reduce(
    (a, m) => a + (m.absentDays ?? 0) + (m.errorDays ?? 0),
    0
  );
  assert.equal(sumWorking, mapped.totalWorkingDays);
  assert.equal(sumPresent, mapped.attendedDays);
  assert.equal(sumAbsentAndError, mapped.absentDays);

  for (const m of withErrors.monthly ?? []) {
    assert.equal(
      m.attendedDays + (m.absentDays ?? 0) + (m.halfPresentDays ?? 0) + (m.errorDays ?? 0),
      m.workingDays
    );
  }
  assert.equal(
    (withErrors.monthly ?? []).reduce((a, m) => a + m.workingDays, 0),
    withErrors.totalWorkingDays
  );
  assert.equal(
    (withErrors.monthly ?? []).reduce((a, m) => a + m.attendedDays, 0),
    withErrors.attendedDays
  );
  assert.equal(
    (withErrors.monthly ?? []).reduce((a, m) => a + (m.absentDays ?? 0) + (m.errorDays ?? 0), 0),
    withErrors.absentDays
  );
});

test('PIN auto-formatting, masking, config thresholds, and What-If Estimator', () => {
  assert.equal(formatSbtetPinInput('24001cs001'), '24001-CS-001');
  assert.equal(formatSbtetPinInput('21601ece045'), '21601-ECE-045');
  assert.equal(maskPin('24001-CS-001'), '24•••-CS-•••');

  assert.equal(getAttendanceStatus(75).label, 'Eligible');
  assert.equal(getAttendanceStatus(74.99).label, 'Condonation only');
  assert.equal(getAttendanceStatus(65).label, 'Condonation only');
  assert.equal(getAttendanceStatus(64.99).label, 'Not eligible');

  const safeProj = calculateWhatIfProjection({
    totalDays: 80,
    presentDays: 64,
    upcomingDays: 0,
    plannedAttendDays: 0,
  });
  assert.equal(safeProj.valid, true);
  assert.equal(safeProj.projectedPercentage, 80);
  assert.equal(safeProj.daysNeededFor75, 0);
  assert.equal(safeProj.daysCanMissAt75, 5);

  const needProj = calculateWhatIfProjection({
    totalDays: 80,
    presentDays: 50,
    upcomingDays: 0,
    plannedAttendDays: 0,
  });
  assert.equal(needProj.valid, true);
  assert.equal(needProj.daysNeededFor75, 40); // max(0, 3*80 - 4*50) = 40

  const zeroProj = calculateWhatIfProjection({
    totalDays: 0,
    presentDays: 0,
    upcomingDays: 0,
    plannedAttendDays: 0,
  });
  assert.equal(zeroProj.valid, true);
  assert.equal(zeroProj.projectedPercentage, 0);
  assert.equal(zeroProj.daysNeededFor75, 0);
  assert.equal(zeroProj.daysCanMissAt75, 0);

  assert.equal(
    calculateWhatIfProjection({
      totalDays: -1,
      presentDays: 0,
      upcomingDays: 0,
      plannedAttendDays: 0,
    }).valid,
    false
  );
  assert.equal(
    calculateWhatIfProjection({
      totalDays: 10,
      presentDays: 11,
      upcomingDays: 0,
      plannedAttendDays: 0,
    }).valid,
    false
  );
});

test('Bunk Planner handles 75%, just below 75%, 65%, no remaining days, unreachable 75%, and discrepancies', () => {
  // 1. Exactly 75% (P=75, T=100, S=100 -> R=0)
  const exact75 = calculateBunkPlan({
    presentDays: 75,
    conductedDays: 100,
    semesterTotalDays: 100,
  });
  assert.equal(exact75.valid, true);
  assert.equal(exact75.remainingDays, 0);
  assert.equal(exact75.bunkDays, 0);
  assert.equal(exact75.reachable75, true);
  assert.equal(exact75.simulatedStatus.label, 'Eligible');

  // 2. Just below 75% with no remaining days (P=74, T=100, S=100 -> R=0, needed=75)
  const justBelow75 = calculateBunkPlan({
    presentDays: 74,
    conductedDays: 100,
    semesterTotalDays: 100,
  });
  assert.equal(justBelow75.valid, true);
  assert.equal(justBelow75.reachable75, false);
  assert.equal(justBelow75.bestPossiblePercentage, 74);
  assert.equal(justBelow75.simulatedStatus.label, 'Condonation only');

  // 3. Exactly 65% with no remaining days
  const exact65 = calculateBunkPlan({
    presentDays: 65,
    conductedDays: 100,
    semesterTotalDays: 100,
  });
  assert.equal(exact65.valid, true);
  assert.equal(exact65.reachable75, false);
  assert.equal(exact65.simulatedStatus.label, 'Condonation only');

  // 4. Unreachable 75% with remaining days (P=40, T=80, S=100 -> R=20, max=60 < 75)
  const unreachable = calculateBunkPlan({
    presentDays: 40,
    conductedDays: 80,
    semesterTotalDays: 100,
  });
  assert.equal(unreachable.valid, true);
  assert.equal(unreachable.reachable75, false);
  assert.equal(unreachable.mustAttend, 35);
  assert.equal(unreachable.bestPossiblePercentage, 60);

  // 5. Reachable with bunk allowance (P=55, T=60, S=100 -> R=40, needed=75, bunkDays=20)
  const reachable = calculateBunkPlan({
    presentDays: 55,
    conductedDays: 60,
    semesterTotalDays: 100,
    simulatedBunkDays: 10,
  });
  assert.equal(reachable.valid, true);
  assert.equal(reachable.bunkDays, 20);
  assert.equal(reachable.simulatedPercentage, 85);
  assert.equal(reachable.simulatedStatus.label, 'Eligible');

  // 6. Without S: safeToSkipNow = max(0, floor(4P/3) - T)
  const noS = calculateBunkPlan({
    presentDays: 60,
    conductedDays: 70,
    semesterTotalDays: null,
  });
  assert.equal(noS.valid, true);
  assert.equal(noS.hasSemesterTotal, false);
  assert.equal(noS.safeToSkipNow, 10);

  // 7. Validation: S < T, P > T, T === 0
  assert.equal(
    calculateBunkPlan({ presentDays: 10, conductedDays: 20, semesterTotalDays: 15 }).valid,
    false
  );
  assert.equal(
    calculateBunkPlan({ presentDays: 25, conductedDays: 20, semesterTotalDays: 100 }).valid,
    false
  );
  const zeroT = calculateBunkPlan({ presentDays: 0, conductedDays: 0, semesterTotalDays: null });
  assert.equal(zeroT.valid, true);
  assert.equal(zeroT.safeToSkipNow, 0);

  // 8. Discrepancy between summary and monthly totals
  const discrepant = calculateBunkPlan({
    presentDays: 50,
    conductedDays: 60,
    semesterTotalDays: 100,
    monthly: [{ month: 'Nov 2026', workingDays: 30, attendedDays: 20, percentage: 66.67 }],
  });
  assert.equal(discrepant.valid, true);
  assert.equal(discrepant.hasDiscrepancy, true);
});
