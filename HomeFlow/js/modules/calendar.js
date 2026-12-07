import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { formatDateHe } from '../utils/dates.js';

export async function renderCalendar() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [tasks, projects, maintenance] = await Promise.all([
    db.getAll(STORES.TASKS),
    db.getAll(STORES.PROJECTS),
    db.getAll(STORES.MAINTENANCE_RULES)
  ]);

  const events = [
    ...tasks
      .filter((t) => !t.archived && t.dueDate && t.status !== 'הושלמה' && t.status !== 'בוטלה')
      .map((t) => ({ date: t.dueDate, title: t.title, type: 'משימה', hash: `#/tasks/${t.id}` })),
    ...projects
      .filter((p) => !p.archived && p.dueDate && p.status !== 'הושלם')
      .map((p) => ({ date: p.dueDate, title: p.name, type: 'פרויקט', hash: `#/projects/${p.id}` })),
    ...maintenance
      .filter((m) => m.nextDueDate)
      .map((m) => ({ date: m.nextDueDate, title: m.name, type: 'תחזוקה', hash: '#/maintenance' }))
  ].sort((a, b) => a.date.localeCompare(b.date));

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>לוח שנה</h1>
        <p class="text-muted">ריכוז אירועים, משימות, פרויקטים ותחזוקה קרובה</p>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3>אירועים ומועדים קרובים (${events.length})</h3></div>
      ${
        events.length === 0
          ? `<p class="text-muted">אין אירועים מתוכננים עם תאריך יעד.</p>`
          : `<div style="display:flex;flex-direction:column;gap:0.6rem;">
              ${events
                .map(
                  (ev) => `
                <a href="${ev.hash}" style="display:flex;justify-content:space-between;align-items:center;padding:0.65rem;border-radius:var(--radius-sm);background:var(--bg-main);">
                  <div>
                    <strong>${escapeHtml(ev.title)}</strong>
                    <span class="badge" style="margin-right:0.5rem;">${ev.type}</span>
                  </div>
                  <span class="text-muted">${formatDateHe(ev.date)}</span>
                </a>
              `
                )
                .join('')}
            </div>`
      }
    </div>
  `;
}
