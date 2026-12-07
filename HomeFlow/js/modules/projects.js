import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { toAgorot, formatCurrency } from '../utils/currency.js';
import { formatDateHe } from '../utils/dates.js';
import { calculateProjectProgress, getProjectTemplates } from '../services/projectService.js';
import { renderProgressBar } from '../components/progressBar.js';
import { renderEmptyState } from '../components/emptyState.js';
import { showToast } from '../components/toast.js';
import { navigate } from '../router.js';
import { confirmDialog } from '../components/modal.js';

export async function renderProjects() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [projects, tasks] = await Promise.all([
    db.getAll(STORES.PROJECTS),
    db.getAll(STORES.TASKS)
  ]);
  const activeProjects = projects.filter((p) => !p.archived);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>פרויקטים</h1>
        <p class="text-muted">תכנון, מעקב וביצוע פרויקטים בבית</p>
      </div>
      <div class="page-header-actions">
        <a href="#/projects/new" class="btn btn-primary"><i data-lucide="plus"></i> פרויקט חדש מתבנית</a>
      </div>
    </div>

    ${
      activeProjects.length === 0
        ? renderEmptyState({
            icon: 'folder-kanban',
            title: 'אין פרויקטים עדיין',
            description: 'צרו פרויקט חדש ובחרו תבנית משימות חכמה שתלווה אתכם צעד אחר צעד.',
            actionHtml: `<a href="#/projects/new" class="btn btn-primary">צור פרויקט ראשון</a>`
          })
        : `<div class="grid grid-3">
            ${activeProjects
              .map((p) => {
                const pTasks = tasks.filter((t) => t.projectId === p.id);
                const progress = calculateProjectProgress(pTasks);
                return `
                  <div class="card card-interactive" style="display:flex;flex-direction:column;justify-content:space-between;gap:1rem;">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:0.5rem;">
                        <h3><a href="#/projects/${p.id}">${escapeHtml(p.name)}</a></h3>
                        <span class="badge">${escapeHtml(p.status || 'בתכנון')}</span>
                      </div>
                      <p class="text-muted" style="font-size:0.85rem;margin-bottom:0.75rem;">${escapeHtml(p.goal || p.description || '')}</p>
                      ${renderProgressBar(progress, 'התקדמות')}
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:0.75rem;">
                      <span class="text-muted" style="font-size:0.82rem;">תקציב: ${formatCurrency(p.budgetAgorot || 0)}</span>
                      <a href="#/projects/${p.id}" class="btn btn-secondary btn-sm">פתח פרויקט</a>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>`
    }
  `;
}

export async function renderNewProjectWizard() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [templates, rooms] = await Promise.all([
    getProjectTemplates(),
    db.getAll(STORES.ROOMS)
  ]);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <a href="#/projects" class="text-muted">&rarr; חזרה לפרויקטים</a>
        <h1>יצירת פרויקט חדש</h1>
      </div>
    </div>

    <div class="card" style="max-width:720px;">
      <form id="new-project-form">
        <div class="form-group">
          <label class="form-label" for="pr-template">בחירת תבנית חכמה</label>
          <select id="pr-template" class="form-control">
            <option value="">פרויקט ריק (ללא תבנית)</option>
            ${templates.map((t) => `<option value="${t.id}">${escapeHtml(t.name)} (${t.tasks.length} משימות)</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="pr-name">שם הפרויקט *</label>
          <input type="text" id="pr-name" class="form-control" required placeholder="לדוגמה: שדרוג המרפסת לקיץ">
        </div>
        <div class="form-group">
          <label class="form-label" for="pr-goal">מטרת הפרויקט</label>
          <input type="text" id="pr-goal" class="form-control" placeholder="מה נרצה להשיג?">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pr-room">חדר משויך</label>
            <select id="pr-room" class="form-control">
              <option value="">ללא חדר ספציפי</option>
              ${rooms.filter((r) => !r.archived).map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="pr-budget">תקציב מתוכנן (₪)</label>
            <input type="number" id="pr-budget" class="form-control" min="0" placeholder="0">
          </div>
          <div class="form-group">
            <label class="form-label" for="pr-due">תאריך יעד</label>
            <input type="date" id="pr-due" class="form-control">
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:0.75rem;margin-top:1rem;">
          <a href="#/projects" class="btn btn-secondary">ביטול</a>
          <button type="submit" class="btn btn-primary">צור פרויקט וטען משימות</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById('new-project-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tplId = document.getElementById('pr-template').value;
    const tpl = templates.find((t) => t.id === tplId);
    const roomId = document.getElementById('pr-room').value || null;

    const project = await db.add(STORES.PROJECTS, {
      name: document.getElementById('pr-name').value.trim(),
      goal: document.getElementById('pr-goal').value.trim(),
      type: tpl?.type || 'פרויקט מותאם אישית',
      roomIds: roomId ? [roomId] : [],
      budgetAgorot: toAgorot(document.getElementById('pr-budget').value),
      dueDate: document.getElementById('pr-due').value || null,
      status: 'בתכנון',
      archived: false
    });

    if (tpl && Array.isArray(tpl.tasks)) {
      for (const t of tpl.tasks) {
        await db.add(STORES.TASKS, {
          title: t.title,
          category: t.category || 'משימות כלליות',
          priority: t.priority || 'בינונית',
          status: 'ממתינה',
          projectId: project.id,
          roomId,
          estimatedDuration: t.estimatedDuration || null,
          archived: false
        });
      }
    }

    await db.logActivity('project_created', `נוצר פרויקט: ${project.name}`, project.id);
    showToast('הפרויקט נוצר בהצלחה!', 'success');
    navigate(`#/projects/${project.id}`);
  });
}

export async function renderProjectDetail({ id }) {
  const main = document.getElementById('main-content');
  if (!main) return;

  const project = await db.getById(STORES.PROJECTS, id);
  if (!project) {
    navigate('#/projects');
    return;
  }

  const [tasks, expenses] = await Promise.all([
    db.getByIndex(STORES.TASKS, 'projectId', id),
    db.getByIndex(STORES.EXPENSES, 'projectId', id)
  ]);

  const progress = calculateProjectProgress(tasks);
  const spent = expenses.reduce((s, e) => s + (e.amountAgorot || 0), 0);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <a href="#/projects" class="text-muted">&rarr; חזרה לפרויקטים</a>
        <h1>${escapeHtml(project.name)} <span class="badge">${escapeHtml(project.status)}</span></h1>
        ${project.goal ? `<p class="text-muted">${escapeHtml(project.goal)}</p>` : ''}
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-danger btn-sm" id="delete-project-btn">מחק פרויקט</button>
      </div>
    </div>

    <div class="grid grid-3" style="margin-bottom:1.5rem;">
      <div class="card">
        <div class="stat-label" style="margin-bottom:0.5rem;">התקדמות (${tasks.filter((t) => t.status === 'הושלמה').length}/${tasks.filter((t) => t.status !== 'בוטלה').length})</div>
        ${renderProgressBar(progress)}
      </div>
      <div class="card">
        <div class="stat-label">תקציב מול ביצוע</div>
        <div class="stat-value">${formatCurrency(spent)} / ${formatCurrency(project.budgetAgorot || 0)}</div>
      </div>
      <div class="card">
        <div class="stat-label">תאריך יעד</div>
        <div class="stat-value">${formatDateHe(project.dueDate)}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>משימות הפרויקט</h3>
        <a href="#/tasks" class="btn btn-secondary btn-sm">ניהול משימות</a>
      </div>
      ${
        tasks.length === 0
          ? `<p class="text-muted">אין משימות בפרויקט זה.</p>`
          : tasks
              .map(
                (t) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:0.5rem 0;border-bottom:1px solid var(--border-color);">
                <a href="#/tasks/${t.id}">${escapeHtml(t.title)}</a>
                <span class="badge">${escapeHtml(t.status)}</span>
              </div>
            `
              )
              .join('')
      }
    </div>
  `;

  document.getElementById('delete-project-btn')?.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'מחיקת פרויקט', message: 'האם למחוק את הפרויקט?', confirmText: 'מחק' });
    if (ok) {
      await db.delete(STORES.PROJECTS, id);
      showToast('הפרויקט נמחק', 'success');
      navigate('#/projects');
    }
  });
}
