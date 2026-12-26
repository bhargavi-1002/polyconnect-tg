'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { MonthlyAttendanceItem } from '@/app/api/attendance/lookup/route';

export function MonthlyChart({ data }: { data: MonthlyAttendanceItem[] }) {
  if (!data || data.length === 0) return null;

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E7EAF0" />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#697386' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#697386' }} />
          <Tooltip />
          <Bar dataKey="percentage" fill="#2457D6" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
