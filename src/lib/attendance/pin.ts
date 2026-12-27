export const SBTET_PIN_REGEX = /^([0-9]{2})([0-9]{3})-([A-Z]{2,4})-([0-9]{3})$/;

export const SAVED_PIN_STORAGE_KEY = 'sbtet_connect_saved_pin';
export const PENDING_PIN_SESSION_KEY = 'sbtet_connect_pending_pin';

export function normalizeSbtetPin(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Auto-uppercases and formats a Polytechnic PIN as DDCCC-BBB-RRR while typing.
 */
export function formatSbtetPinInput(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length <= 5) {
    return cleaned;
  }
  const collegePart = cleaned.slice(0, 5);
  const rest = cleaned.slice(5);

  // Branch is 2-4 letters, followed by up to 3 digits
  const branchMatch = rest.match(/^([A-Z]{1,4})(.*)$/);
  if (!branchMatch) {
    return `${collegePart}-${rest}`;
  }

  const branch = branchMatch[1];
  const roll = branchMatch[2].replace(/[^0-9]/g, '').slice(0, 3);
  if (roll.length > 0) {
    return `${collegePart}-${branch}-${roll}`;
  }
  return `${collegePart}-${branch}`;
}

export function maskPin(pin: string): string {
  const normalized = normalizeSbtetPin(pin);
  const parts = normalized.split('-');
  if (parts.length !== 3) return '•••••-••-•••';
  return `${parts[0].slice(0, 2)}•••-${parts[1]}-•••`;
}
