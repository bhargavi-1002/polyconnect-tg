import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAttendanceEstimate } from '../attendance/calculator.ts';
import {
  extractResultsFromText,
  inspectPdfText,
  PIN_REGEX,
} from '../results/pdf-ingestion.ts';
import { SYNTHETIC_TEST_RESULTS } from '../results/synthetic-fixtures.ts';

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

test('Results PDF inspector detects scheme and OCR need', () => {
  const textPdf = inspectPdfText(
    'SBTET TELANGANA C-24 DIPLOMA EXAMINATION RESULTS\nPIN: 99001-CS-001\nCS-101 | Mathematics | 84 | 100 | A | PASS',
    1
  );
  assert.equal(textPdf.scheme, 'C-24');
  assert.equal(textPdf.requiresOcr, false);

  const scannedPdf = inspectPdfText('   ', 2);
  assert.equal(scannedPdf.requiresOcr, true);
});

test('Results PDF extractor parses subjects and deduplicates by subjectCode', () => {
  const sample = `
    99001-CS-001
    CS-101 | Mathematics | 84 | 100 | A | PASS
    CS-101 | Mathematics | 84 | 100 | A | PASS
    CS-102 | Programming in C | 88 | 100 | A | PASS
  `;
  const map = extractResultsFromText(sample);
  assert.equal(map.has('99001-CS-001'), true);
  assert.equal(map.get('99001-CS-001')?.length, 2);
});

test('Synthetic PIN fixtures and PIN regex validation', () => {
  assert.equal(PIN_REGEX.test('99001-CS-001'), true);
  assert.equal(PIN_REGEX.test('INVALID'), false);
  assert.equal(SYNTHETIC_TEST_RESULTS['99001-CS-001'].overallStatus, 'PASS');
  assert.equal(SYNTHETIC_TEST_RESULTS['99001-CS-002'].overallStatus, 'WITHHELD');
});
