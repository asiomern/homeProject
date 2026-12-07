import { db } from '../database.js';
import { STORES } from '../config.js';

/**
 * Calculate project progress percentage.
 * Cancelled tasks are excluded. Project with 0 active tasks returns 0%.
 */
export function calculateProjectProgress(tasks) {
  const active = (tasks || []).filter((t) => !t.archived && t.status !== 'בוטלה');
  if (active.length === 0) return 0;
  const completed = active.filter((t) => t.status === 'הושלמה').length;
  return Math.round((completed / active.length) * 100);
}

/**
 * Load project templates from data/templates.json and merge with any custom templates in IndexedDB
 */
export async function getProjectTemplates() {
  let builtIn = [];
  try {
    const res = await fetch('./data/templates.json');
    if (res.ok) {
      const data = await res.json();
      builtIn = data.templates || [];
    }
  } catch (err) {
    console.error('Failed to load templates.json:', err);
  }
  const custom = await db.getAll(STORES.PROJECT_TEMPLATES);
  return [...builtIn, ...custom];
}
