import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAttendanceRateLimit } from '@/lib/attendance/rate-limit';

export const SBTET_PIN_REGEX = /^([0-9]{2})([0-9]{3})-([A-Z]{2,4})-([0-9]{3})$/;

const LookupSchema = z.object({
  pin: z.string().min(1).max(30),
});

export interface MonthlyAttendanceItem {
  month: string;
  workingDays: number;
  attendedDays: number;
  percentage: number;
}

export interface DailyAttendanceItem {
  date: string;
  day: string;
  status: 'Present' | 'Absent' | 'Holiday';
}

export interface SubjectAttendanceItem {
  subjectCode: string;
  subjectName: string;
  conductedDays: number;
  attendedDays: number;
  percentage: number;
}

export interface AttendanceLookupResponse {
  state:
    | 'found'
    | 'not_found'
    | 'invalid_pin'
    | 'source_unavailable'
    | 'invalid_response'
    | 'server_error';
  message: string;
  record?: {
    pin: string;
    overallPercentage: number;
    totalWorkingDays: number;
    attendedDays: number;
    absentDays?: number;
    status: string;
    lastUpdated?: string;
    monthly?: MonthlyAttendanceItem[];
    daily?: DailyAttendanceItem[];
    subjects?: SubjectAttendanceItem[];
  };
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rate = checkAttendanceRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          state: 'server_error',
          message: `Too many requests. Please wait ${rate.retryAfterSec} seconds and try again.`,
        } satisfies AttendanceLookupResponse,
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = LookupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          state: 'invalid_pin',
          message: 'Please enter your Polytechnic PIN.',
        } satisfies AttendanceLookupResponse,
        { status: 400 }
      );
    }

    const normalizedPin = parsed.data.pin.trim().toUpperCase();
    if (!SBTET_PIN_REGEX.test(normalizedPin)) {
      return NextResponse.json(
        {
          state: 'invalid_pin',
          message:
            'Invalid Polytechnic PIN format. Expected format: DDCCC-BBB-RRR (for example, 24001-CS-001).',
        } satisfies AttendanceLookupResponse,
        { status: 400 }
      );
    }

    const authorizedApiUrl = process.env.SBTET_ATTENDANCE_API_URL;
    if (authorizedApiUrl) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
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
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (upstream.status === 404) {
          return NextResponse.json({
            state: 'not_found',
            message: 'No attendance record was returned for this Polytechnic PIN.',
          } satisfies AttendanceLookupResponse);
        }

        if (!upstream.ok) {
          return NextResponse.json(
            {
              state: 'source_unavailable',
              message:
                'The authorized attendance service is temporarily unavailable. Please try again later.',
            } satisfies AttendanceLookupResponse,
            { status: 502 }
          );
        }

        const data = await upstream.json().catch(() => null);
        if (
          !data ||
          typeof data.overallPercentage !== 'number' ||
          typeof data.totalWorkingDays !== 'number' ||
          typeof data.attendedDays !== 'number'
        ) {
          return NextResponse.json(
            {
              state: 'invalid_response',
              message: 'Received an invalid response from the attendance data source.',
            } satisfies AttendanceLookupResponse,
            { status: 502 }
          );
        }

        return NextResponse.json({
          state: 'found',
          message: 'Authorized attendance record retrieved.',
          record: {
            pin: normalizedPin,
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
        } satisfies AttendanceLookupResponse);
      } catch {
        clearTimeout(timer);
        return NextResponse.json(
          {
            state: 'server_error',
            message: 'Connection to the authorized attendance source failed or timed out.',
          } satisfies AttendanceLookupResponse,
          { status: 502 }
        );
      }
    }

    // No public authorized SBTET attendance API is currently connected
    return NextResponse.json({
      state: 'source_unavailable',
      message:
        'Live SBTET attendance retrieval is unavailable because no authorized SBTET or college attendance API is currently connected (official SBTET portals are session/WAF-protected). You can use the manual Attendance Calculator below to estimate your percentage.',
    } satisfies AttendanceLookupResponse);
  } catch {
    return NextResponse.json(
      {
        state: 'server_error',
        message: 'Unexpected server error while checking attendance.',
      } satisfies AttendanceLookupResponse,
      { status: 500 }
    );
  }
}
