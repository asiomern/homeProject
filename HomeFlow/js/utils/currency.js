/**
 * Convert shekels (number or string) to integer agorot to prevent floating point rounding errors.
 * @param {number|string} shekels
 * @returns {number}
 */
export function toAgorot(shekels) {
  const num = parseFloat(shekels);
  if (isNaN(num) || num < 0) return 0;
  return Math.round(num * 100);
}

/**
 * Convert integer agorot to shekels (number).
 * @param {number} agorot
 * @returns {number}
 */
export function fromAgorot(agorot) {
  const num = parseInt(agorot, 10);
  if (isNaN(num)) return 0;
  return num / 100;
}

/**
 * Format agorot as Israeli Shekel currency string (e.g. ₪1,250.00 or ₪1,250)
 * @param {number} agorot
 * @param {boolean} showDecimals
 * @returns {string}
 */
export function formatCurrency(agorot, showDecimals = false) {
  const shekels = fromAgorot(agorot);
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  }).format(shekels);
}
