import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAttendanceRateLimit } from '@/lib/attendance/rate-limit';
import {
  SBTET_PIN_REGEX,
  fetchLiveSbtetAttendance,
  type AttendanceLookupResponse,
  type AttendanceRecord,
  type DailyAttendanceItem,
  type MonthlyAttendanceItem,
  type SubjectAttendanceItem,
} from '@/lib/attendance/sbtet';

export const preferredRegion = 'bom1';

export {
  SBTET_PIN_REGEX,
  type AttendanceLookupResponse,
  type AttendanceRecord,
  type DailyAttendanceItem,
  type MonthlyAttendanceItem,
  type SubjectAttendanceItem,
};

const LookupSchema = z.object({
  pin: z.string().min(1).max(30),
});

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
};

function jsonResponse(body: AttendanceLookupResponse, status = 200) {
  return NextResponse.json(body, { status, headers: PRIVATE_HEADERS });
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rate = checkAttendanceRateLimit(ip);
    if (!rate.allowed) {
      return jsonResponse(
        {
          state: 'server_error',
          message: `Too many requests. Please wait ${rate.retryAfterSec} seconds and try again.`,
        },
        429
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = LookupSchema.safeParse(body);
    if (!parsed.success) {
      return jsonResponse(
        {
          state: 'invalid_pin',
          message: 'Please enter your Polytechnic PIN.',
        },
        400
      );
    }

    const normalizedPin = parsed.data.pin.trim().toUpperCase();
    if (!SBTET_PIN_REGEX.test(normalizedPin)) {
      return jsonResponse(
        {
          state: 'invalid_pin',
          message:
            'Invalid Polytechnic PIN format. Expected format: DDCCC-BBB-RRR (for example, 24001-CS-001).',
        },
        400
      );
    }

    const authorizedApiUrl = process.env.SBTET_ATTENDANCE_API_URL;
    if (authorizedApiUrl) {
      const startedAt = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const logFailure = (failureType: string) => {
        console.warn(`[attendance-lookup] failure=${failureType} durationMs=${Date.now() - startedAt}`);
      };
      try {
        const upstream = await fetch(authorizedApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.SBTET_ATTENDANCE_API_KEY
              ? { Authorization: `Bearer ${process.env.SBTET_ATTENDANCE_API_KEY}` }
              : {}),
          },
          body: JSON.stringify({ pin: normalizedPin }),
          cache: 'no-store',
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (upstream.status === 401 || upstream.status === 403) {
          logFailure(`http_${upstream.status}`);
          return jsonResponse(
            {
              state: 'unauthorized',
              message: 'Access to the authorized attendance service is not permitted.',
            },
            upstream.status
          );
        }

        if (upstream.status === 404) {
          logFailure('http_404');
          return jsonResponse({
            state: 'not_found',
            message: 'No attendance record was returned for this Polytechnic PIN.',
          });
        }

        if (!upstream.ok) {
          logFailure(`http_${upstream.status}`);
          return jsonResponse(
            {
              state: 'source_unavailable',
              message:
                'The authorized attendance service is temporarily unavailable. Please try again later.',
            },
            502
          );
        }

        const data = await upstream.json().catch(() => null);
        if (
          !data ||
          typeof data.overallPercentage !== 'number' ||
          typeof data.totalWorkingDays !== 'number' ||
          typeof data.attendedDays !== 'number'
        ) {
          logFailure('invalid_response');
          return jsonResponse(
            {
              state: 'invalid_response',
              message: 'Received an invalid response from the attendance data source.',
            },
            502
          );
        }

        return jsonResponse({
          state: 'found',
          message: 'Authorized attendance record retrieved.',
          record: {
            pin: normalizedPin,
            studentName: typeof data.studentName === 'string' ? data.studentName : undefined,
            collegeCode: typeof data.collegeCode === 'string' ? data.collegeCode : undefined,
            collegeName: typeof data.collegeName === 'string' ? data.collegeName : undefined,
            branchCode: typeof data.branchCode === 'string' ? data.branchCode : undefined,
            scheme: typeof data.scheme === 'string' ? data.scheme : undefined,
            semester: typeof data.semester === 'string' ? data.semester : undefined,
            academicYear: typeof data.academicYear === 'string' ? data.academicYear : undefined,
            overallPercentage: data.overallPercentage,
            totalWorkingDays: data.totalWorkingDays,
            attendedDays: data.attendedDays,
            absentDays:
              typeof data.absentDays === 'number'
                ? data.absentDays
                : Math.max(0, data.totalWorkingDays - data.attendedDays),
            status: data.status || 'Verified',
            lastUpdated: typeof data.lastUpdated === 'string' ? data.lastUpdated : undefined,
            monthly: Array.isArray(data.monthly) ? data.monthly : undefined,
            daily: Array.isArray(data.daily) ? data.daily : undefined,
            subjects: Array.isArray(data.subjects) ? data.subjects : undefined,
          },
        });
      } catch (err) {
        clearTimeout(timer);
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        logFailure(isTimeout ? 'timeout' : 'connection_error');
        return jsonResponse(
          {
            state: 'server_error',
            message: 'Connection to the authorized attendance source failed or timed out.',
          },
          502
        );
      }
    }

    // Fetch live attendance directly from the official SBTET Telangana public endpoint
    const liveResult = await fetchLiveSbtetAttendance(normalizedPin);
    const httpStatus =
      liveResult.state === 'unauthorized'
        ? 403
        : liveResult.state === 'source_unavailable' || liveResult.state === 'invalid_response'
          ? 502
          : 200;

    return jsonResponse(liveResult, httpStatus);
  } catch {
    return jsonResponse(
      {
        state: 'server_error',
        message: 'Unexpected server error while checking attendance.',
      },
      500
    );
  }
}
