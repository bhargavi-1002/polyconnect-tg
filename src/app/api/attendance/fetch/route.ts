import { NextResponse } from 'next/server';
import {
  ALT_SBTET_ATTENDANCE_URL,
  OFFICIAL_SBTET_ATTENDANCE_URL,
  parseSbtetPin,
  type AttendanceFetchResult,
} from '@/lib/integrations/sbtet-attendance';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const rawPin = typeof body?.pin === 'string' ? body.pin : '';

    const parsed = parseSbtetPin(rawPin);
    if (!parsed.valid) {
      const invalidRes: AttendanceFetchResult = {
        status: 'invalid_pin',
        message: parsed.error || 'Invalid Polytechnic PIN.',
        officialPortalUrl: OFFICIAL_SBTET_ATTENDANCE_URL,
        altPortalUrl: ALT_SBTET_ATTENDANCE_URL,
        dataSource: 'integration_unavailable',
      };
      return NextResponse.json(invalidRes, { status: 400 });
    }

    // Check if an authorized institutional/SBTET API endpoint is configured
    const authorizedApiUrl = process.env.SBTET_ATTENDANCE_API_URL;
    if (authorizedApiUrl) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const upstream = await fetch(authorizedApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.SBTET_ATTENDANCE_API_KEY
              ? { Authorization: `Bearer ${process.env.SBTET_ATTENDANCE_API_KEY}` }
              : {}),
          },
          body: JSON.stringify({ pin: parsed.normalized }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (upstream.ok) {
          const data = await upstream.json();
          return NextResponse.json({
            status: 'success',
            message: 'Attendance retrieved from authorized institutional integration.',
            officialPortalUrl: OFFICIAL_SBTET_ATTENDANCE_URL,
            altPortalUrl: ALT_SBTET_ATTENDANCE_URL,
            pinMetadata: {
              batchYearPrefix: parsed.batchYearPrefix!,
              collegeCode: parsed.collegeCode!,
              branchCode: parsed.branchCode!,
              inferredScheme: parsed.inferredScheme!,
            },
            studentInfo: data.studentInfo,
            subjects: data.subjects || [],
            dataSource: 'officially_verified',
          } satisfies AttendanceFetchResult);
        }
      } catch {
        clearTimeout(timeout);
        const errRes: AttendanceFetchResult = {
          status: 'error',
          message:
            'Unable to reach the configured attendance service. Please check your connection or use the official SBTET portal.',
          officialPortalUrl: OFFICIAL_SBTET_ATTENDANCE_URL,
          altPortalUrl: ALT_SBTET_ATTENDANCE_URL,
          dataSource: 'integration_unavailable',
        };
        return NextResponse.json(errRes, { status: 502 });
      }
    }

    // No public unauthenticated SBTET API exists; return honest limitation + fallback
    const unavailableRes: AttendanceFetchResult = {
      status: 'integration_unavailable',
      message:
        'SBTET Telangana does not provide a public, unauthenticated API for direct PIN attendance lookup (the official portal is WAF/session-protected). Check your live biometric attendance on the official SBTET portal, then import your CSV/JSON or enter your subject rows below.',
      officialPortalUrl: OFFICIAL_SBTET_ATTENDANCE_URL,
      altPortalUrl: ALT_SBTET_ATTENDANCE_URL,
      pinMetadata: {
        batchYearPrefix: parsed.batchYearPrefix!,
        collegeCode: parsed.collegeCode!,
        branchCode: parsed.branchCode!,
        inferredScheme: parsed.inferredScheme!,
      },
      dataSource: 'integration_unavailable',
    };

    return NextResponse.json(unavailableRes, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        status: 'error',
        message: 'Unexpected error while processing attendance lookup.',
        officialPortalUrl: OFFICIAL_SBTET_ATTENDANCE_URL,
        altPortalUrl: ALT_SBTET_ATTENDANCE_URL,
        dataSource: 'integration_unavailable',
      } satisfies AttendanceFetchResult,
      { status: 500 }
    );
  }
}
