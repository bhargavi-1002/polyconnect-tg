import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCurrentAttendance,
  predictFutureAttendance,
} from './attendance.ts';
import { validateAttendanceInputs } from './input-validator.ts';
import {
  parseSbtetPin,
  parseAttendanceCsv,
} from '../integrations/sbtet-attendance.ts';

test('100% attendance', () => {
  const res = calculateCurrentAttendance({ attendedDays: 50, conductedDays: 50, schemeId: 'C-24' });
  assert.equal(res.valid, true);
  assert.equal(res.percentage, 100);
  assert.equal(res.status, 'normal_eligible');
});

test('90% attendance', () => {
  const res = calculateCurrentAttendance({ attendedDays: 90, conductedDays: 100, schemeId: 'C-24' });
  assert.equal(res.valid, true);
  assert.equal(res.percentage, 90);
  assert.equal(res.status, 'normal_eligible');
  assert.equal(res.canMissDays, 20);
});

test('Exactly the normal threshold (75%)', () => {
  const res = calculateCurrentAttendance({ attendedDays: 75, conductedDays: 100, schemeId: 'C-21' });
  assert.equal(res.valid, true);
  assert.equal(res.percentage, 75);
  assert.equal(res.status, 'normal_eligible');
  assert.equal(res.additionalDaysNeeded, 0);
  assert.equal(res.canMissDays, 0);
});

test('Just below the normal threshold (74%)', () => {
  const res = calculateCurrentAttendance({ attendedDays: 74, conductedDays: 100, schemeId: 'C-24' });
  assert.equal(res.valid, true);
  assert.equal(res.percentage, 74);
  assert.equal(res.status, 'below_normal_condonation');
  assert.equal(res.additionalDaysNeeded, 4);
});

test('Condonation threshold (65%)', () => {
  const res = calculateCurrentAttendance({ attendedDays: 65, conductedDays: 100, schemeId: 'C-24' });
  assert.equal(res.valid, true);
  assert.equal(res.percentage, 65);
  assert.equal(res.status, 'below_normal_condonation');
});

test('Below condonation threshold (64%)', () => {
  const res = calculateCurrentAttendance({ attendedDays: 64, conductedDays: 100, schemeId: 'C-24' });
  assert.equal(res.valid, true);
  assert.equal(res.percentage, 64);
  assert.equal(res.status, 'below_condonation');
});

test('Zero days conducted and zero attended', () => {
  const zeroConducted = calculateCurrentAttendance({ attendedDays: 0, conductedDays: 0 });
  assert.equal(zeroConducted.valid, false);
  assert.equal(zeroConducted.status, 'insufficient');

  const zeroAttended = calculateCurrentAttendance({ attendedDays: 0, conductedDays: 40 });
  assert.equal(zeroAttended.valid, true);
  assert.equal(zeroAttended.percentage, 0);
  assert.equal(zeroAttended.status, 'below_condonation');
});

test('Invalid values rejected', () => {
  assert.equal(validateAttendanceInputs(-1, 10).valid, false);
  assert.equal(validateAttendanceInputs(15, 10).valid, false);
  assert.equal(validateAttendanceInputs(0, 0).valid, false);
  assert.equal(validateAttendanceInputs('abc', '10').valid, false);
});

test('No remaining days in future predictor', () => {
  const res = predictFutureAttendance({
    completedDays: 90,
    attendedDays: 68,
    remainingDays: 0,
    thresholdPct: 75,
  });
  assert.equal(res.valid, true);
  assert.equal(res.requiredFutureAttended, 0);
  assert.equal(res.isAchievable, true);
});

test('Target mathematically impossible', () => {
  const res = predictFutureAttendance({
    completedDays: 70,
    attendedDays: 35,
    remainingDays: 20,
    thresholdPct: 75,
  });
  assert.equal(res.valid, true);
  assert.equal(res.finalTotalDays, 90);
  assert.equal(res.requiredFutureAttended, 33);
  assert.equal(res.isAchievable, false);
  assert.equal(res.maxPossiblePercentage, 61.11);
});

test('Different scheme configurations (C-18 vs OTHER unverified)', () => {
  const c18 = calculateCurrentAttendance({ attendedDays: 70, conductedDays: 100, schemeId: 'C-18' });
  assert.equal(c18.status, 'below_normal_condonation');

  const other = calculateCurrentAttendance({ attendedDays: 70, conductedDays: 100, schemeId: 'OTHER' });
  assert.equal(other.status, 'below_normal_unverified');
  assert.equal(other.rule.isVerifiedRule, false);
});

test('Valid SBTET PINs parse batch, college code, branch, and scheme', () => {
  const p24 = parseSbtetPin('24001-cs-001');
  assert.equal(p24.valid, true);
  assert.equal(p24.collegeCode, '001');
  assert.equal(p24.branchCode, 'CS');
  assert.equal(p24.inferredScheme, 'C-24');

  const p21 = parseSbtetPin('21601-ECE-045');
  assert.equal(p21.valid, true);
  assert.equal(p21.inferredScheme, 'C-21');
});

test('Invalid SBTET PINs are rejected clearly', () => {
  assert.equal(parseSbtetPin('').valid, false);
  assert.equal(parseSbtetPin('12345').valid, false);
  assert.equal(parseSbtetPin('24001-CS').valid, false);
  assert.equal(parseSbtetPin('24001-CS-1').valid, false);
});

test('CSV import parser handles valid and invalid attendance rows', () => {
  const ok = parseAttendanceCsv(
    'SubjectCode,SubjectName,Conducted,Attended\nCS-301,Data Structures,40,32\nCS-302,DBMS,40,26'
  );
  assert.equal(ok.error, undefined);
  assert.equal(ok.rows.length, 2);
  assert.equal(ok.rows[0].percentage, 80);
  assert.equal(ok.rows[1].absences, 14);

  const bad = parseAttendanceCsv('CS-301,Data Structures,30,35');
  assert.ok(bad.error);
  assert.equal(bad.rows.length, 0);
});
