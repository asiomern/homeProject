/**
 * Validate required text field
 * @param {string} value
 * @param {string} fieldName
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateRequired(value, fieldName) {
  if (!value || !String(value).trim()) {
    return { valid: false, message: `השדה "${fieldName}" הוא שדה חובה` };
  }
  return { valid: true };
}

/**
 * Validate non-negative number
 * @param {number|string} value
 * @param {string} fieldName
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateNonNegative(value, fieldName) {
  if (value === '' || value === null || value === undefined) return { valid: true };
  const num = Number(value);
  if (isNaN(num) || num < 0) {
    return { valid: false, message: `השדה "${fieldName}" חייב להיות מספר חיובי או 0` };
  }
  return { valid: true };
}
