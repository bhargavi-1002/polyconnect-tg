import type { AttendanceRecord } from './sbtet.ts';
import { getAttendanceStatus } from './config.ts';
import { maskPin } from './pin.ts';

export function buildAttendanceShareText(
  record: AttendanceRecord,
  options: { includePin: boolean }
): string {
  const status = getAttendanceStatus(record.overallPercentage);
  const missed =
    typeof record.absentDays === 'number'
      ? record.absentDays
      : Math.max(0, record.totalWorkingDays - record.attendedDays);

  const lines = [
    `My Attendance — Attendance Summary`,
    options.includePin ? `PIN: ${record.pin}` : `PIN: ${maskPin(record.pin)} (hidden)`,
    `Attendance: ${record.overallPercentage}% (${status.label})`,
    `Present: ${record.attendedDays} / ${record.totalWorkingDays} days (${missed} absent)`,
    `Checked via My Attendance`,
  ];
  return lines.join('\n');
}

export async function renderAttendanceShareImage(
  record: AttendanceRecord,
  options: { includePin: boolean }
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const status = getAttendanceStatus(record.overallPercentage);
  const missed =
    typeof record.absentDays === 'number'
      ? record.absentDays
      : Math.max(0, record.totalWorkingDays - record.attendedDays);

  // Background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Top Indigo Banner
  ctx.fillStyle = '#3730A3';
  ctx.fillRect(0, 0, canvas.width, 92);

  // Mini progress-ring emblem
  ctx.save();
  ctx.fillStyle = '#1E1B4B';
  ctx.beginPath();
  ctx.roundRect(40, 22, 48, 48, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 46, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#4ADE80';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(64, 46, 14, -Math.PI / 2, Math.PI * 1.1);
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(58, 46);
  ctx.lineTo(62, 50);
  ctx.lineTo(71, 41);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px Inter, system-ui, sans-serif';
  ctx.fillText('My Attendance', 102, 50);

  ctx.fillStyle = '#C7D2FE';
  ctx.font = '500 16px Inter, system-ui, sans-serif';
  ctx.fillText('For Telangana Polytechnic students', 102, 74);

  // Card container
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 118, 820, 300, 18);
  ctx.fill();
  ctx.stroke();

  // Percentage & Status
  ctx.fillStyle = status.ringStroke;
  ctx.font = 'bold 64px Inter, system-ui, sans-serif';
  ctx.fillText(`${record.overallPercentage}%`, 72, 210);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 24px Inter, system-ui, sans-serif';
  ctx.fillText(`Status: ${status.label}`, 72, 255);

  ctx.fillStyle = '#475569';
  ctx.font = '500 18px Inter, system-ui, sans-serif';
  const pinLabel = options.includePin ? `PIN: ${record.pin}` : `PIN: ${maskPin(record.pin)}`;
  ctx.fillText(pinLabel, 72, 295);

  // Stats row
  const stats = [
    { label: 'Working Days', value: String(record.totalWorkingDays) },
    { label: 'Days Present', value: String(record.attendedDays) },
    { label: 'Days Absent', value: String(missed) },
  ];

  stats.forEach((item, idx) => {
    const x = 72 + idx * 255;
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.roundRect(x, 326, 232, 68, 12);
    ctx.fill();

    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.fillText(item.label, x + 16, 352);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px Inter, system-ui, sans-serif';
    ctx.fillText(item.value, x + 16, 380);
  });

  // Footer disclaimer
  ctx.fillStyle = '#64748B';
  ctx.font = '500 14px Inter, system-ui, sans-serif';
  ctx.fillText('Independent companion — not an official SBTET Telangana portal.', 44, 452);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
