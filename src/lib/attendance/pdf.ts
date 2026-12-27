import { jsPDF } from 'jspdf';
import type { AttendanceRecord } from '@/lib/attendance/sbtet';
import type { AttendanceEstimate } from '@/lib/attendance/calculator';

/**
 * Generates and downloads a clean PDF attendance report for the retrieved record.
 */
export function downloadAttendancePdf(
  record: AttendanceRecord,
  insight: AttendanceEstimate | null
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  let y = 48;

  // Header
  doc.setFillColor(36, 87, 214);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('POLYCONNECT TG — Attendance Report', margin, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Generated ${new Date().toLocaleString()}${record.lastUpdated ? ` • Source updated: ${record.lastUpdated}` : ''}`,
    margin,
    52
  );

  y = 94;
  doc.setTextColor(23, 32, 51);

  // Student Details Box
  doc.setDrawColor(231, 234, 240);
  doc.setFillColor(247, 248, 252);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 74, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(record.studentName || `PIN: ${record.pin}`, margin + 14, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(105, 115, 134);
  const metaLine1 = [
    `PIN: ${record.pin}`,
    record.collegeName
      ? `College: ${record.collegeName}`
      : record.collegeCode
        ? `College Code: ${record.collegeCode}`
        : null,
    record.branchCode ? `Branch: ${record.branchCode}` : null,
  ]
    .filter(Boolean)
    .join('   •   ');
  const metaLine2 = [
    record.semester ? `Semester: ${record.semester}` : null,
    record.scheme ? `Scheme: ${record.scheme}` : null,
    record.academicYear ? `Academic Year: ${record.academicYear}` : null,
    `Status: ${record.status}`,
  ]
    .filter(Boolean)
    .join('   •   ');

  doc.text(metaLine1, margin + 14, y + 42);
  doc.text(metaLine2, margin + 14, y + 58);

  y += 96;

  // Overall Summary Row
  const missed =
    typeof record.absentDays === 'number'
      ? record.absentDays
      : Math.max(0, record.totalWorkingDays - record.attendedDays);

  const summaryItems = [
    { label: 'Overall Attendance', value: `${record.overallPercentage}%` },
    { label: 'Conducted', value: String(record.totalWorkingDays) },
    { label: 'Attended', value: String(record.attendedDays) },
    { label: 'Missed', value: String(missed) },
  ];

  const boxWidth = (pageWidth - margin * 2 - 24) / 4;
  summaryItems.forEach((item, idx) => {
    const x = margin + idx * (boxWidth + 8);
    doc.setDrawColor(231, 234, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, boxWidth, 52, 6, 6, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(105, 115, 134);
    doc.text(item.label, x + 10, y + 18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(23, 32, 51);
    doc.text(item.value, x + 10, y + 40);
  });

  y += 74;

  // Recovery / Safety Insight
  if (insight && insight.valid) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(23, 32, 51);
    doc.text('Attendance Safety & Recovery Insight (75% Target)', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(65, 75, 95);
    const wrapped = doc.splitTextToSize(insight.explanation, pageWidth - margin * 2);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 13 + 12;
  }

  // Subject-wise or Monthly Table
  const hasSubjects = Boolean(record.subjects && record.subjects.length > 0);
  const rows = hasSubjects
    ? record.subjects!.map((s) => ({
        label: s.subjectName ? `${s.subjectName} (${s.subjectCode})` : s.subjectCode,
        conducted: s.conductedDays,
        attended: s.attendedDays,
        missed: Math.max(0, s.conductedDays - s.attendedDays),
        pct: s.percentage,
      }))
    : (record.monthly ?? []).map((m) => ({
        label: m.month,
        conducted: m.workingDays,
        attended: m.attendedDays,
        missed: Math.max(0, m.workingDays - m.attendedDays),
        pct: m.percentage,
      }));

  if (rows.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(23, 32, 51);
    doc.text(hasSubjects ? 'Subject-wise Attendance' : 'Monthly Attendance Breakdown', margin, y);
    y += 14;

    const colX = [margin, margin + 235, margin + 310, margin + 385, margin + 455];
    doc.setFillColor(247, 248, 252);
    doc.rect(margin, y, pageWidth - margin * 2, 22, 'F');
    doc.setFontSize(9);
    doc.setTextColor(105, 115, 134);
    doc.text(hasSubjects ? 'Subject' : 'Month', colX[0] + 8, y + 15);
    doc.text('Conducted', colX[1], y + 15);
    doc.text('Present', colX[2], y + 15);
    doc.text('Missed', colX[3], y + 15);
    doc.text('Attendance', colX[4], y + 15);
    y += 22;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 32, 51);
    for (const row of rows) {
      if (y > 760) {
        doc.addPage();
        y = 48;
      }
      doc.setDrawColor(231, 234, 240);
      doc.line(margin, y + 20, pageWidth - margin, y + 20);
      doc.text(row.label.slice(0, 38), colX[0] + 8, y + 14);
      doc.text(String(row.conducted), colX[1], y + 14);
      doc.text(String(row.attended), colX[2], y + 14);
      doc.text(String(row.missed), colX[3], y + 14);
      doc.text(`${row.pct}%`, colX[4], y + 14);
      y += 21;
    }

    // Total row
    const totalConducted = rows.reduce((acc, r) => acc + r.conducted, 0);
    const totalAttended = rows.reduce((acc, r) => acc + r.attended, 0);
    const totalMissed = Math.max(0, totalConducted - totalAttended);
    const weightedPct =
      totalConducted > 0 ? Math.round((totalAttended / totalConducted) * 10000) / 100 : 0;

    doc.setFillColor(247, 248, 252);
    doc.rect(margin, y, pageWidth - margin * 2, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('Total (Weighted)', colX[0] + 8, y + 15);
    doc.text(String(totalConducted), colX[1], y + 15);
    doc.text(String(totalAttended), colX[2], y + 15);
    doc.text(String(totalMissed), colX[3], y + 15);
    doc.text(`${weightedPct}%`, colX[4], y + 15);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 130, 145);
  doc.text(
    'POLYCONNECT TG — Independent companion report based on retrieved attendance data.',
    margin,
    doc.internal.pageSize.getHeight() - 28
  );

  doc.save(`${record.pin}-attendance-report.pdf`);
}
