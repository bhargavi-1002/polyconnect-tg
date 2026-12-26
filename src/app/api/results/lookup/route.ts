import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PIN_REGEX } from '@/lib/results/pdf-ingestion';
import { checkRateLimit } from '@/lib/results/rate-limit';
import { SYNTHETIC_TEST_RESULTS } from '@/lib/results/synthetic-fixtures';
import type { ResultLookupResponse } from '@/lib/results/types';

const OFFICIAL_PORTAL_URL =
  'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal';

const LookupSchema = z.object({
  pin: z.string().min(1).max(30),
  scheme: z.enum(['C-24', 'C-21', 'C-18']).default('C-24'),
  semester: z.string().min(1).max(40).default('Semester 1'),
  examType: z.enum(['Regular', 'Supplementary']).default('Regular'),
});

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          state: 'server_error',
          message: `Too many lookup requests. Please wait ${rate.retryAfterSec} seconds and try again.`,
          officialPortalUrl: OFFICIAL_PORTAL_URL,
        } satisfies ResultLookupResponse,
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = LookupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          state: 'invalid_pin',
          message: 'Please provide a valid Polytechnic PIN, scheme, and semester.',
          officialPortalUrl: OFFICIAL_PORTAL_URL,
        } satisfies ResultLookupResponse,
        { status: 400 }
      );
    }

    const normalizedPin = parsed.data.pin.trim().toUpperCase();
    if (!PIN_REGEX.test(normalizedPin)) {
      return NextResponse.json(
        {
          state: 'invalid_pin',
          message:
            'Invalid PIN format. Expected SBTET format DDCCC-BBB-RRR (for example, 24001-CS-001).',
          officialPortalUrl: OFFICIAL_PORTAL_URL,
        } satisfies ResultLookupResponse,
        { status: 400 }
      );
    }

    // 1. Check authorized external SBTET results service if configured
    const authorizedApi = process.env.SBTET_RESULTS_API_URL;
    if (authorizedApi) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const upstream = await fetch(authorizedApi, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pin: normalizedPin,
            scheme: parsed.data.scheme,
            semester: parsed.data.semester,
            examType: parsed.data.examType,
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (upstream.status === 404) {
          return NextResponse.json({
            state: 'not_found',
            message: 'No result record found for the entered PIN and examination.',
            officialPortalUrl: OFFICIAL_PORTAL_URL,
          } satisfies ResultLookupResponse);
        }

        if (upstream.ok) {
          const data = await upstream.json();
          if (data?.record?.overallStatus === 'WITHHELD') {
            return NextResponse.json({
              state: 'withheld',
              message: 'This result is marked as WITHHELD by the examination board.',
              officialPortalUrl: OFFICIAL_PORTAL_URL,
              record: data.record,
            } satisfies ResultLookupResponse);
          }
          return NextResponse.json({
            state: 'found',
            message: 'Verified result retrieved.',
            officialPortalUrl: OFFICIAL_PORTAL_URL,
            record: data.record,
          } satisfies ResultLookupResponse);
        }
      } catch {
        clearTimeout(timer);
        return NextResponse.json(
          {
            state: 'source_unavailable',
            message:
              'Unable to reach the configured results source right now. Please use the official SBTET Student Portal.',
            officialPortalUrl: OFFICIAL_PORTAL_URL,
          } satisfies ResultLookupResponse,
          { status: 502 }
        );
      }
    }

    // 2. Synthetic test fixtures (only in non-production or when explicitly enabled for testing)
    const allowSynthetic =
      process.env.NODE_ENV !== 'production' || process.env.ENABLE_SYNTHETIC_RESULTS === 'true';
    if (allowSynthetic && normalizedPin in SYNTHETIC_TEST_RESULTS) {
      const rec = SYNTHETIC_TEST_RESULTS[normalizedPin];
      if (rec.overallStatus === 'WITHHELD') {
        return NextResponse.json({
          state: 'withheld',
          message: 'Synthetic test case: Result is WITHHELD.',
          officialPortalUrl: OFFICIAL_PORTAL_URL,
          record: rec,
        } satisfies ResultLookupResponse);
      }
      return NextResponse.json({
        state: 'found',
        message: 'Synthetic test fixture loaded (not official SBTET data).',
        officialPortalUrl: OFFICIAL_PORTAL_URL,
        record: rec,
      } satisfies ResultLookupResponse);
    }

    // 3. Honest fallback when no authorized live result database/API is connected yet
    return NextResponse.json({
      state: 'source_unavailable',
      message:
        'Live SBTET result database is not connected yet (pending authorized PDF ingestion / official API). Check your official result directly on the SBTET Student Portal.',
      officialPortalUrl: OFFICIAL_PORTAL_URL,
    } satisfies ResultLookupResponse);
  } catch {
    return NextResponse.json(
      {
        state: 'server_error',
        message: 'Unexpected server error while looking up results.',
        officialPortalUrl: OFFICIAL_PORTAL_URL,
      } satisfies ResultLookupResponse,
      { status: 500 }
    );
  }
}
