import {
  Award,
  CheckSquare,
  Clock,
  BookOpen,
  FileSpreadsheet,
  BadgeCheck,
} from 'lucide-react';
import type { SbtetService } from '@/lib/sbtet-services';

export function ServiceIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: SbtetService['icon'];
  className?: string;
}) {
  switch (name) {
    case 'award':
      return <Award className={className} />;
    case 'check-square':
      return <CheckSquare className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'file-spreadsheet':
      return <FileSpreadsheet className={className} />;
    case 'badge-check':
      return <BadgeCheck className={className} />;
  }
}
