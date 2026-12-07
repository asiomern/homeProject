/**
 * Return today's date in YYYY-MM-DD format
 * @returns {string}
 */
export function todayISO() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Return current timestamp in ISO 8601 format
 * @returns {string}
 */
export function nowISO() {
  return new Date().toISOString();
}

/**
 * Format YYYY-MM-DD or ISO string to Hebrew date (e.g. 07/12/2026)
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDateHe(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Format ISO timestamp to Hebrew date + time
 * @param {string} isoStr
 * @returns {string}
 */
export function formatDateTimeHe(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Add days to a YYYY-MM-DD date
 * @param {string} dateStr
 * @param {number} days
 * @returns {string}
 */
export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Add months to a YYYY-MM-DD date
 * @param {string} dateStr
 * @param {number} months
 * @returns {string}
 */
export function addMonths(dateStr, months) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Check if a YYYY-MM-DD date is strictly before today
 * @param {string} dateStr
 * @returns {boolean}
 */
export function isOverdue(dateStr) {
  if (!dateStr) return false;
  return dateStr < todayISO();
}

/**
 * Check if a YYYY-MM-DD date is today
 * @param {string} dateStr
 * @returns {boolean}
 */
export function isToday(dateStr) {
  if (!dateStr) return false;
  return dateStr === todayISO();
}

/**
 * Get Hebrew greeting based on current hour
 * @returns {string}
 */
export function getGreetingHe() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'בוקר טוב';
  if (hour >= 12 && hour < 17) return 'צהריים טובים';
  if (hour >= 17 && hour < 21) return 'ערב טוב';
  return 'לילה טוב';
}

/**
 * Get full Hebrew today string (e.g. יום שני, 7 בדצמבר 2026)
 * @returns {string}
 */
export function getTodayFullHe() {
  return new Date().toLocaleDateString('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}
