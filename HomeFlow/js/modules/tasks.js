import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { formatDateHe, isOverdue, nowISO } from '../utils/dates.js';
import { openModal, closeModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderEmptyState } from '../components/emptyState.js';

const CATEGORIES = ['ניקיון', 'סידור', 'ארגון', 'תיקונים', 'תחזוקה', 'רכישות', 'עיצוב', 'שדרוג', 'התקנה', 'שיפוץ', 'מיון ופינוי', 'משימות כלליות'];
const STATUSES = ['ממתינה', 'מתוכננת', 'בביצוע', 'ממתינה לציוד', 'ממתינה לבעל מקצוע', 'הושלמה', 'בוטלה'];
const PRIORITIES = ['נמוכה', 'בינונית', 'גבוהה', 'דחופה'];

let viewMode = 'list'; // list | kanban

export async function renderTasks() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [tasks, rooms, projects] = await Promise.all([
    db.getAll(STORES.TASKS),
    db.getAll(STORES.ROOMS),
    db.getAll(STORES.PROJECTS)
  ]);

  const activeTasks = tasks.filter((t) => !t.archived);
  const roomMap = Object.fromEntries(rooms.map((r) => [r.id, r.name]));

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>משימות</h1>
        <p class="text-muted">ניהול כלל המשימות והמטלות בבית</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="toggle-task-view">
          <i data-lucide="${viewMode === 'list' ? 'columns' : 'list'}"></i>
          ${viewMode === 'list' ? 'תצוגת Kanban' : 'תצוגת רשימה'}
        </button>
        <button type="button" class="btn btn-primary" id="add-task-btn">
          <i data-lucide="plus"></i> משימה חדשה
        </button>
      </div>
    </div>

    ${
      activeTasks.length === 0
        ? renderEmptyState({
            icon: 'check-square',
            title: 'אין משימות עדיין',
            description: 'צרו את המשימה הראשונה שלכם ושייכו אותה לחדר או לפרויקט.',
            actionHtml: `<button type="button" class="btn btn-primary" id="empty-add-task-btn">צור משימה ראשונה</button>`
          })
        : viewMode === 'kanban'
        ? renderKanban(activeTasks, roomMap)
        : renderTaskList(activeTasks, roomMap)
    }
  `;

  document.getElementById('toggle-task-view')?.addEventListener('click', () => {
    viewMode = viewMode === 'list' ? 'kanban' : 'list';
    renderTasks();
  });

  document.getElementById('add-task-btn')?.addEventListener('click', () => openTaskModal(null, rooms, projects));
  document.getElementById('empty-add-task-btn')?.addEventListener('click', () => openTaskModal(null, rooms, projects));

  main.querySelectorAll('[data-complete-task]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const task = await db.getById(STORES.TASKS, btn.dataset.completeTask);
      if (!task) return;
      const isDone = task.status === 'הושלמה';
      await db.update(STORES.TASKS, {
        ...task,
        status: isDone ? 'ממתינה' : 'הושלמה',
        completedAt: isDone ? null : nowISO()
      });
      if (!isDone) {
        await db.logActivity('task_completed', `הושלמה משימה: ${task.title}`, task.id);
      }
      renderTasks();
    });
  });

  main.querySelectorAll('[data-edit-task]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const task = await db.getById(STORES.TASKS, btn.dataset.editTask);
      if (task) openTaskModal(task, rooms, projects);
    });
  });

  main.querySelectorAll('[data-delete-task]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'מחיקת משימה', message: 'האם למחוק משימה זו?', confirmText: 'מחק' });
      if (ok) {
        await db.delete(STORES.TASKS, btn.dataset.deleteTask);
        showToast('המשימה נמחקה', 'success');
        renderTasks();
      }
    });
  });
}

function renderTaskList(tasks, roomMap) {
  return `
    <div class="card table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>סטטוס</th>
            <th>משימה</th>
            <th>חדר</th>
            <th>קטגוריה</th>
            <th>עדיפות</th>
            <th>תאריך יעד</th>
            <th>פעולות</th>
          </tr>
        </thead>
        <tbody>
          ${tasks
            .map((t) => {
              const overdue = t.status !== 'הושלמה' && t.status !== 'בוטלה' && isOverdue(t.dueDate);
              return `
                <tr>
                  <td>
                    <button type="button" class="btn-icon" data-complete-task="${t.id}" title="סמן כהושלמה">
                      <i data-lucide="${t.status === 'הושלמה' ? 'check-circle-2' : 'circle'}" style="color:${t.status === 'הושלמה' ? 'var(--color-success)' : 'var(--text-muted)'};"></i>
                    </button>
                  </td>
                  <td>
                    <a href="#/tasks/${t.id}" style="font-weight:600;${t.status === 'הושלמה' ? 'text-decoration:line-through;opacity:0.6;' : ''}">${escapeHtml(t.title)}</a>
                  </td>
                  <td>${escapeHtml(roomMap[t.roomId] || '—')}</td>
                  <td><span class="badge">${escapeHtml(t.category || 'כללי')}</span></td>
                  <td><span class="badge ${t.priority === 'דחופה' ? 'badge-error' : t.priority === 'גבוהה' ? 'badge-warning' : ''}">${escapeHtml(t.priority || 'בינונית')}</span></td>
                  <td class="${overdue ? 'text-error' : ''}">${formatDateHe(t.dueDate)}</td>
                  <td>
                    <div style="display:flex;gap:0.25rem;">
                      <button type="button" class="btn-icon" data-edit-task="${t.id}"><i data-lucide="edit-2" style="width:15px;height:15px;"></i></button>
                      <button type="button" class="btn-icon" data-delete-task="${t.id}"><i data-lucide="trash-2" style="width:15px;height:15px;"></i></button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderKanban(tasks, roomMap) {
  const cols = ['ממתינה', 'מתוכננת', 'בביצוע', 'הושלמה'];
  return `
    <div class="kanban-board">
      ${cols
        .map((status) => {
          const colTasks = tasks.filter((t) => t.status === status);
          return `
            <div class="kanban-col">
              <div class="kanban-col-header">
                <span>${status}</span>
                <span class="badge">${colTasks.length}</span>
              </div>
              ${colTasks
                .map(
                  (t) => `
                <div class="card" style="padding:0.85rem;">
                  <div style="font-weight:600;margin-bottom:0.35rem;"><a href="#/tasks/${t.id}">${escapeHtml(t.title)}</a></div>
                  <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);">
                    <span>${escapeHtml(roomMap[t.roomId] || '')}</span>
                    <span>${formatDateHe(t.dueDate)}</span>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export async function renderTaskDetail({ id }) {
  const main = document.getElementById('main-content');
  if (!main) return;
  const task = await db.getById(STORES.TASKS, id);
  if (!task) {
    main.innerHTML = `<p>המשימה לא נמצאה.</p>`;
    return;
  }
  main.innerHTML = `
    <div class="page-header">
      <div>
        <a href="#/tasks" class="text-muted">&rarr; חזרה למשימות</a>
        <h1>${escapeHtml(task.title)}</h1>
      </div>
    </div>
    <div class="card">
      <p><strong>סטטוס:</strong> ${escapeHtml(task.status)}</p>
      <p><strong>עדיפות:</strong> ${escapeHtml(task.priority)}</p>
      <p><strong>קטגוריה:</strong> ${escapeHtml(task.category)}</p>
      <p><strong>תאריך יעד:</strong> ${formatDateHe(task.dueDate)}</p>
      <p style="margin-top:0.75rem;">${escapeHtml(task.description || 'אין תיאור מפורט.')}</p>
    </div>
  `;
}

function openTaskModal(existing, rooms, projects) {
  openModal({
    title: existing ? 'עריכת משימה' : 'משימה חדשה',
    content: `
      <form id="task-form">
        <div class="form-group">
          <label class="form-label" for="tk-title">שם המשימה *</label>
          <input type="text" id="tk-title" class="form-control" value="${escapeHtml(existing?.title || '')}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="tk-room">חדר</label>
            <select id="tk-room" class="form-control">
              <option value="">ללא שיוך</option>
              ${rooms.map((r) => `<option value="${r.id}" ${existing?.roomId === r.id ? 'selected' : ''}>${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-project">פרויקט</label>
            <select id="tk-project" class="form-control">
              <option value="">ללא שיוך</option>
              ${projects.map((p) => `<option value="${p.id}" ${existing?.projectId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="tk-cat">קטגוריה</label>
            <select id="tk-cat" class="form-control">
              ${CATEGORIES.map((c) => `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-prio">עדיפות</label>
            <select id="tk-prio" class="form-control">
              ${PRIORITIES.map((p) => `<option value="${p}" ${(existing?.priority || 'בינונית') === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-status">סטטוס</label>
            <select id="tk-status" class="form-control">
              ${STATUSES.map((s) => `<option value="${s}" ${(existing?.status || 'ממתינה') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="tk-due">תאריך יעד</label>
          <input type="date" id="tk-due" class="form-control" value="${existing?.dueDate || ''}">
        </div>
        <div class="form-group">
          <label class="form-label" for="tk-desc">תיאור</label>
          <textarea id="tk-desc" class="form-control" rows="2">${escapeHtml(existing?.description || '')}</textarea>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="tk-cancel">ביטול</button>
      <button type="submit" form="task-form" class="btn btn-primary">${existing ? 'שמור' : 'צור משימה'}</button>
    `
  });

  document.getElementById('tk-cancel')?.addEventListener('click', closeModal);
  document.getElementById('task-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...(existing || {}),
      title: document.getElementById('tk-title').value.trim(),
      roomId: document.getElementById('tk-room').value || null,
      projectId: document.getElementById('tk-project').value || null,
      category: document.getElementById('tk-cat').value,
      priority: document.getElementById('tk-prio').value,
      status: document.getElementById('tk-status').value,
      dueDate: document.getElementById('tk-due').value || null,
      description: document.getElementById('tk-desc').value.trim(),
      archived: false
    };
    if (existing) {
      await db.update(STORES.TASKS, payload);
      showToast('המשימה עודכנה', 'success');
    } else {
      const created = await db.add(STORES.TASKS, payload);
      await db.logActivity('task_created', `נוצרה משימה: ${created.title}`, created.id);
      showToast('המשימה נוצרה', 'success');
    }
    closeModal();
    renderTasks();
  });
}
