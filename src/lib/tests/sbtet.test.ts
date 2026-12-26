import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAttendanceEstimate } from '../attendance/calculator.ts';
import { checkAttendanceRateLimit } from '../attendance/rate-limit.ts';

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
