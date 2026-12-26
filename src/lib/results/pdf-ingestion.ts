import { z } from 'zod';
import type { ResultSubjectRow, SbtetScheme } from './types.ts';

export const PIN_REGEX = /^([0-9]{2})([0-9]{3})-([A-Z]{2,4})-([0-9]{3})$/;

export const ExtractedSubjectSchema = z.object({
  subjectCode: z.string().min(2).max(20),
  subjectName: z.string().min(1).max(120),
  marksObtained: z.number().min(0).nullable(),
  maxMarks: z.number().positive().nullable(),
  grade: z.string().max(10).nullable(),
  status: z.enum(['PASS', 'FAIL', 'ABSENT', 'WITHHELD']).nullable(),
});

export interface ParsedDocumentMetadata {
  scheme: SbtetScheme | null;
  examTitle: string;
  requiresOcr: boolean;
}

/**
 * Inspects extracted PDF text to determine whether OCR is needed and
 * identifies scheme and examination metadata without inventing missing values.
 */
export function inspectPdfText(rawText: string, pageCount = 1): ParsedDocumentMetadata {
  const cleaned = rawText.trim();
  const avgCharsPerPage = pageCount > 0 ? cleaned.length / pageCount : cleaned.length;
  const requiresOcr = avgCharsPerPage < 80;

  let scheme: SbtetScheme | null = null;
  if (/\bC-?24\b/i.test(cleaned)) scheme = 'C-24';
  else if (/\bC-?21\b/i.test(cleaned)) scheme = 'C-21';
  else if (/\bC-?18\b/i.test(cleaned)) scheme = 'C-18';

  const firstLine = cleaned.split(/\r?\n/).find((l) => l.trim().length > 5) || 'SBTET Result Document';

  return {
    scheme,
    examTitle: firstLine.trim().slice(0, 120),
    requiresOcr,
  };
}

/**
 * Modular line-based parser for text-extracted SBTET result tables.
 * Supports deduplication by (pin, subjectCode).
 */
export function extractResultsFromText(rawText: string): Map<string, ResultSubjectRow[]> {
  const byPin = new Map<string, ResultSubjectRow[]>();
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let currentPin: string | null = null;

  for (const line of lines) {
    const pinMatch = line.match(/\b([0-9]{5}-[A-Z]{2,4}-[0-9]{3})\b/i);
    if (pinMatch) {
      currentPin = pinMatch[1].toUpperCase();
      if (!byPin.has(currentPin)) {
        byPin.set(currentPin, []);
      }
      continue;
    }

    if (!currentPin) continue;

    // Match pattern: CODE | Subject Name | Marks/Max | Grade | Status (pipe or multi-space)
    const parts = line.includes('|')
      ? line.split('|').map((p) => p.trim())
      : line.split(/\s{2,}/).map((p) => p.trim());

    if (parts.length >= 3 && /^[A-Z]{2,4}-?[0-9]{3,4}$/i.test(parts[0])) {
      const marksNum = Number(parts[2]);
      const parsed = ExtractedSubjectSchema.safeParse({
        subjectCode: parts[0].toUpperCase(),
        subjectName: parts[1],
        marksObtained: Number.isFinite(marksNum) ? marksNum : null,
        maxMarks: parts[3] && Number.isFinite(Number(parts[3])) ? Number(parts[3]) : null,
        grade: parts[4] || null,
        status:
          parts[parts.length - 1]?.toUpperCase() === 'PASS'
            ? 'PASS'
            : parts[parts.length - 1]?.toUpperCase() === 'FAIL'
              ? 'FAIL'
              : parts[parts.length - 1]?.toUpperCase() === 'ABSENT'
                ? 'ABSENT'
                : null,
      });

      if (parsed.success) {
        const existing = byPin.get(currentPin)!;
        if (!existing.some((r) => r.subjectCode === parsed.data.subjectCode)) {
          existing.push(parsed.data);
        }
      }
    }
  }

  return byPin;
}
