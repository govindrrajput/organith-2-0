export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function getOrCreateSessionKey() {
  const key = 'organith_guest_session';
  try {
    let val = localStorage.getItem(key);
    if (!val) {
      val = `org_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
      localStorage.setItem(key, val);
    }
    return val;
  } catch {
    return 'org_ephemeral';
  }
}

export function toTitleCaseInput(value) {
  return String(value || '').replace(/\b([a-z])/g, (char) => char.toUpperCase());
}

export function makeIdempotencyKey(prefix = 'ord') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}
