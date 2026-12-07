import { db } from '../database.js';
import { STORES } from '../config.js';

/**
 * Calculate budget summary: planned, spent, remaining, percent, and alert level
 */
export function calculateBudgetStatus(budget, expenses) {
  const planned = budget?.amountAgorot || 0;
  const relevant = (expenses || []).filter((e) => {
    if (budget.projectId) return e.projectId === budget.projectId;
    if (budget.roomId) return e.roomId === budget.roomId;
    return true; // Home-level budget
  });
  const spent = relevant.reduce((sum, e) => sum + (e.amountAgorot || 0), 0);
  const remaining = planned - spent;
  const percent = planned > 0 ? Math.round((spent / planned) * 100) : 0;

  let alert = null;
  if (planned > 0 && percent >= 100) {
    alert = { type: 'error', text: 'חריגה מהתקציב!' };
  } else if (planned > 0 && percent >= 80) {
    alert = { type: 'warning', text: 'ניצול של מעל 80% מהתקציב' };
  }

  return { planned, spent, remaining, percent, alert };
}

/**
 * Create an expense from a purchased shopping item, preventing duplicate expenses
 */
export async function createExpenseFromShoppingItem(item) {
  if (!item || !item.id) return null;
  const existing = await db.getByIndex(STORES.EXPENSES, 'shoppingItemId', item.id);
  if (existing.length > 0) {
    return null; // Already recorded
  }
  const qty = item.quantity || 1;
  const unitPrice = item.actualPriceAgorot || item.estimatedPriceAgorot || 0;
  const shipping = item.shippingAgorot || 0;
  const totalAgorot = unitPrice * qty + shipping;

  if (totalAgorot <= 0) return null;

  const expense = await db.add(STORES.EXPENSES, {
    description: `רכישה: ${item.name}`,
    amountAgorot: totalAgorot,
    date: new Date().toISOString().slice(0, 10),
    category: item.category || 'רכישות',
    roomId: item.roomId || null,
    projectId: item.projectId || null,
    shoppingItemId: item.id,
    store: item.store || '',
    notes: 'נוצר אוטומטית מרשימת הקניות'
  });

  await db.logActivity('expense_created', `נרשמה הוצאה מרכישה: ${item.name}`, expense.id);
  return expense;
}
