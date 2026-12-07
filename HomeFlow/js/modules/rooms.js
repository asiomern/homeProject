import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { toAgorot, fromAgorot, formatCurrency } from '../utils/currency.js';
import { openModal, closeModal, confirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderEmptyState } from '../components/emptyState.js';
import { navigate } from '../router.js';

const ROOM_TYPES = [
  'סלון', 'מטבח', 'חדר שינה', 'חדר ילדים', 'חדר עבודה',
  'חדר רחצה', 'מרפסת', 'גינה', 'מחסן', 'חדר כביסה', 'כניסה לבית', 'חלל בהתאמה אישית'
];

export async function renderRooms() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const rooms = (await db.getAll(STORES.ROOMS)).filter((r) => !r.archived);
  const tasks = await db.getAll(STORES.TASKS);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>החדרים שלי</h1>
        <p class="text-muted">ניהול חללי הבית, מידות, משימות ותקציבים לפי חדר</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" id="add-room-btn">
          <i data-lucide="plus"></i> הוספת חדר
        </button>
      </div>
    </div>

    ${
      rooms.length === 0
        ? renderEmptyState({
            icon: 'door-open',
            title: 'אין חדרים מוגדרים עדיין',
            description: 'הוסיפו את החדרים והחללים בבית כדי לשייך אליהם משימות, פרויקטים וציוד.',
            actionHtml: `<button type="button" class="btn btn-primary" id="empty-add-room-btn">הוסף חדר ראשון</button>`
          })
        : `<div class="grid grid-3">
            ${rooms
              .map((room) => {
                const openCount = tasks.filter((t) => !t.archived && t.roomId === room.id && t.status !== 'הושלמה' && t.status !== 'בוטלה').length;
                const area = room.length && room.width ? (room.length * room.width).toFixed(1) : room.area || null;
                return `
                  <div class="card card-interactive" style="display:flex;flex-direction:column;justify-content:space-between;gap:1rem;">
                    <div>
                      <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:0.5rem;">
                        <h3><a href="#/rooms/${room.id}">${escapeHtml(room.name)}</a></h3>
                        <span class="badge">${escapeHtml(room.type || 'כללי')}</span>
                      </div>
                      ${room.description ? `<p class="text-muted" style="font-size:0.88rem;margin-bottom:0.5rem;">${escapeHtml(room.description)}</p>` : ''}
                      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;font-size:0.82rem;color:var(--text-muted);">
                        ${area ? `<span>שטח: ${area} מ"ר</span>` : ''}
                        <span>משימות פתוחות: ${openCount}</span>
                      </div>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:0.75rem;">
                      <a href="#/rooms/${room.id}" class="btn btn-secondary btn-sm">כניסה לחדר</a>
                      <div style="display:flex;gap:0.25rem;">
                        <button type="button" class="btn-icon" data-edit-room="${room.id}" title="ערוך"><i data-lucide="edit-2" style="width:16px;height:16px;"></i></button>
                        <button type="button" class="btn-icon" data-delete-room="${room.id}" title="מחק"><i data-lucide="trash-2" style="width:16px;height:16px;"></i></button>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>`
    }
  `;

  document.getElementById('add-room-btn')?.addEventListener('click', () => openRoomModal());
  document.getElementById('empty-add-room-btn')?.addEventListener('click', () => openRoomModal());

  main.querySelectorAll('[data-edit-room]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const room = await db.getById(STORES.ROOMS, btn.dataset.editRoom);
      if (room) openRoomModal(room);
    });
  });

  main.querySelectorAll('[data-delete-room]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'מחיקת חדר',
        message: 'האם למחוק את החדר? פעולה זו אינה ניתנת לביטול.',
        confirmText: 'מחק חדר'
      });
      if (ok) {
        await db.delete(STORES.ROOMS, btn.dataset.deleteRoom);
        await db.logActivity('room_deleted', 'נמחק חדר', btn.dataset.deleteRoom);
        showToast('החדר נמחק', 'success');
        renderRooms();
      }
    });
  });
}

export async function renderRoomDetail({ id }) {
  const main = document.getElementById('main-content');
  if (!main) return;

  const room = await db.getById(STORES.ROOMS, id);
  if (!room) {
    showToast('החדר לא נמצא', 'error');
    navigate('#/rooms');
    return;
  }

  const [tasks, projects, inventory, shopping, expenses] = await Promise.all([
    db.getByIndex(STORES.TASKS, 'roomId', id),
    db.getAll(STORES.PROJECTS),
    db.getByIndex(STORES.INVENTORY, 'roomId', id),
    db.getByIndex(STORES.SHOPPING_ITEMS, 'roomId', id),
    db.getByIndex(STORES.EXPENSES, 'roomId', id)
  ]);

  const roomProjects = projects.filter((p) => !p.archived && Array.isArray(p.roomIds) && p.roomIds.includes(id));
  const totalSpent = expenses.reduce((s, e) => s + (e.amountAgorot || 0), 0);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <a href="#/rooms" class="text-muted" style="font-size:0.85rem;">&rarr; חזרה לחדרים</a>
        <h1>${escapeHtml(room.name)} <span class="badge">${escapeHtml(room.type || '')}</span></h1>
        ${room.description ? `<p class="text-muted">${escapeHtml(room.description)}</p>` : ''}
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-secondary" id="edit-current-room">עריכת פרטים</button>
      </div>
    </div>

    <div class="grid grid-4" style="margin-bottom:1.5rem;">
      <div class="card"><div class="stat-label">משימות בחדר</div><div class="stat-value">${tasks.filter((t) => !t.archived).length}</div></div>
      <div class="card"><div class="stat-label">פרויקטים</div><div class="stat-value">${roomProjects.length}</div></div>
      <div class="card"><div class="stat-label">פריטי מלאי</div><div class="stat-value">${inventory.length}</div></div>
      <div class="card"><div class="stat-label">הוצאות בחדר</div><div class="stat-value">${formatCurrency(totalSpent)}</div></div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-header"><h3>משימות בחדר</h3><a href="#/tasks" class="btn btn-secondary btn-sm">כל המשימות</a></div>
        ${tasks.length === 0 ? `<p class="text-muted">אין משימות משויכות לחדר זה.</p>` : tasks.map((t) => `<div style="padding:0.4rem 0;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;"><a href="#/tasks/${t.id}">${escapeHtml(t.title)}</a><span class="badge">${escapeHtml(t.status)}</span></div>`).join('')}
      </div>
      <div class="card">
        <div class="card-header"><h3>מוצרים לרכישה</h3><a href="#/shopping" class="btn btn-secondary btn-sm">לרשימת הקניות</a></div>
        ${shopping.length === 0 ? `<p class="text-muted">אין מוצרים משויכים לחדר זה.</p>` : shopping.map((s) => `<div style="padding:0.4rem 0;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;"><span>${escapeHtml(s.name)}</span><span class="badge">${escapeHtml(s.status)}</span></div>`).join('')}
      </div>
    </div>
  `;

  document.getElementById('edit-current-room')?.addEventListener('click', () => openRoomModal(room, () => renderRoomDetail({ id })));
}

function openRoomModal(existing = null, onSaved = renderRooms) {
  openModal({
    title: existing ? 'עריכת חדר' : 'הוספת חדר חדש',
    content: `
      <form id="room-form">
        <div class="form-group">
          <label class="form-label" for="rm-name">שם החדר *</label>
          <input type="text" id="rm-name" class="form-control" value="${escapeHtml(existing?.name || '')}" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="rm-type">סוג החדר</label>
          <select id="rm-type" class="form-control">
            ${ROOM_TYPES.map((t) => `<option value="${t}" ${existing?.type === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="rm-length">אורך (מ')</label>
            <input type="number" step="0.1" min="0" id="rm-length" class="form-control" value="${existing?.length || ''}">
          </div>
          <div class="form-group">
            <label class="form-label" for="rm-width">רוחב (מ')</label>
            <input type="number" step="0.1" min="0" id="rm-width" class="form-control" value="${existing?.width || ''}">
          </div>
          <div class="form-group">
            <label class="form-label" for="rm-budget">תקציב חדר (₪)</label>
            <input type="number" min="0" id="rm-budget" class="form-control" value="${existing?.budgetAgorot ? fromAgorot(existing.budgetAgorot) : ''}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="rm-desc">תיאור והערות</label>
          <textarea id="rm-desc" class="form-control" rows="3">${escapeHtml(existing?.description || '')}</textarea>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="rm-cancel">ביטול</button>
      <button type="submit" form="room-form" class="btn btn-primary">${existing ? 'שמור שינויים' : 'צור חדר'}</button>
    `
  });

  document.getElementById('rm-cancel')?.addEventListener('click', closeModal);
  document.getElementById('room-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...(existing || {}),
      name: document.getElementById('rm-name').value.trim(),
      type: document.getElementById('rm-type').value,
      length: parseFloat(document.getElementById('rm-length').value) || null,
      width: parseFloat(document.getElementById('rm-width').value) || null,
      budgetAgorot: toAgorot(document.getElementById('rm-budget').value),
      description: document.getElementById('rm-desc').value.trim(),
      archived: existing?.archived || false
    };
    if (existing) {
      await db.update(STORES.ROOMS, payload);
      showToast('החדר עודכן', 'success');
    } else {
      const created = await db.add(STORES.ROOMS, payload);
      await db.logActivity('room_created', `נוסף חדר: ${created.name}`, created.id);
      showToast('החדר נוצר בהצלחה', 'success');
    }
    closeModal();
    onSaved();
  });
}
