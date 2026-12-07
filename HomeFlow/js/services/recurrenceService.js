import { addDays, addMonths, todayISO } from '../utils/dates.js';

export function calculateNextDueDate(fromDate, frequency, customInterval = 1) {
  const base = fromDate || todayISO();
  const interval = Math.max(1, parseInt(customInterval, 10) || 1);

  switch (frequency) {
    case 'יומית':
      return addDays(base, 1);
    case 'שבועית':
      return addDays(base, 7);
    case 'חודשית':
      return addMonths(base, 1);
    case 'אחת למספר ימים':
      return addDays(base, interval);
    case 'אחת למספר שבועות':
      return addDays(base, interval * 7);
    case 'אחת למספר חודשים':
      return addMonths(base, interval);
    case 'רבעונית':
      return addMonths(base, 3);
    case 'חצי שנתית':
      return addMonths(base, 6);
    case 'שנתית':
      return addMonths(base, 12);
    default:
      return addMonths(base, 1);
  }
}
