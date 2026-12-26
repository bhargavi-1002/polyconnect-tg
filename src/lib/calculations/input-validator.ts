export interface ValidationResult {
  valid: boolean;
  value: number;
  error?: string;
}

export function validateNonNegativeInt(raw: string | number, label: string): ValidationResult {
  const str = String(raw).trim();
  if (str === '') {
    return { valid: false, value: 0, error: `${label} is required.` };
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0 || !Number.isInteger(num)) {
    return { valid: false, value: 0, error: `${label} must be a whole number (0 or greater).` };
  }
  return { valid: true, value: num };
}

export function validateAttendanceInputs(
  attendedRaw: string | number,
  conductedRaw: string | number
): { valid: boolean; attended: number; conducted: number; error?: string } {
  const att = validateNonNegativeInt(attendedRaw, 'Total days attended');
  if (!att.valid) return { valid: false, attended: 0, conducted: 0, error: att.error };

  const cond = validateNonNegativeInt(conductedRaw, 'Total instructional days conducted');
  if (!cond.valid) return { valid: false, attended: 0, conducted: 0, error: cond.error };

  if (cond.value === 0) {
    return {
      valid: false,
      attended: att.value,
      conducted: 0,
      error: 'Total instructional days conducted must be greater than zero.',
    };
  }

  if (att.value > cond.value) {
    return {
      valid: false,
      attended: att.value,
      conducted: cond.value,
      error: 'Total days attended cannot exceed total instructional days conducted.',
    };
  }

  return { valid: true, attended: att.value, conducted: cond.value };
}
