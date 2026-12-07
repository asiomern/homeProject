import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { todayISO, formatDateHe, isOverdue } from '../utils/dates.js';
import { calculateNextDueDate } from '../services/recurrenceService.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderEmptyState } from '../components/emptyState.js';

const FREQUENCIES = ['יומית', 'שבועית', 'חודשית', 'רבעונית', 'חצי שנתית', 'שנתית'];

export async function renderMaintenance() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [rules, rooms] = await Promise.all([
    db.getAll(STORES.MAINTENANCE_RULES),
    db.getAll(STORES.ROOMS)
  ]);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>תחזוקה שוטפת</h1>
        <p class="text-muted">מעקב אחר פעולות תחזוקה חוזרות בבית</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" id="add-maint-btn"><i data-lucide="plus"></i> פעולת תחזוקה</button>
      </div>
    </div>

    ${
      rules.length === 0
        ? renderEmptyState({
            icon: 'wrench',
            title: 'אין פעולות תחזוקה מוגדרות',
            description: 'הוסיפו פעולות תחזוקה חוזרות כמו ניקוי מסנני מזגן, בדיקת נזילות או החלפת סוללות.',
            actionHtml: `<button type="button" class="btn btn-primary" id="empty-add-maint-btn">הוסף פעולת תחזוקה</button>`
          })
        : `<div class="grid grid-3">
            ${rules
              .map(
                (r) => `
              <div class="card">
                <div class="card-header">
                  <h3>${escapeHtml(r.name)}</h3>
                  <span class="badge">${escapeHtml(r.frequency)}</span>
                </div>
                <p class="text-muted" style="font-size:0.85rem;margin-bottom:0.75rem;">
                  מועד הבא: <strong class="${isOverdue(r.nextDueDate) ? 'text-error' : ''}">${formatDateHe(r.nextDueDate)}</strong>
                </p>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <button type="button" class="btn btn-primary btn-sm" data-complete-maint="${r.id}">בוצע היום</button>
                  <button type="button" class="btn-icon" data-delete-maint="${r.id}"><i data-lucide="trash-2" style="width:15px;height:15px;"></i></button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>`
    }
  `;

  document.getElementById('add-maint-btn')?.addEventListener('click', () => openMaintModal(rooms));
  document.getElementById('empty-add-maint-btn')?.addEventListener('click', () => openMaintModal(rooms));

  main.querySelectorAll('[data-complete-maint]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const rule = await db.getById(STORES.MAINTENANCE_RULES, btn.dataset.completeMaint);
      if (!rule) return;
      const today = todayISO();
      const nextDueDate = calculateNextDueDate(today, rule.frequency);
      await db.add(STORES.MAINTENANCE_HISTORY, { ruleId: rule.id, completedAt: today });
      await db.update(STORES.MAINTENANCE_RULES, { ...rule, lastCompletedDate: today, nextDueDate });
      await db.logActivity('maintenance_completed', `בוצעה תחזוקה: ${rule.name}`, rule.id);
      showToast(`עודכן! מועד הבא: ${formatDateHe(nextDueDate)}`, 'success');
      renderMaintenance();
    });
  });

  main.querySelectorAll('[data-delete-maint]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await db.delete(STORES.MAINTENANCE_RULES, btn.dataset.deleteMaint);
      showToast('פעולת התחזוקה נמחקה', 'success');
      renderMaintenance();
    });
  });
}

function openMaintModal(rooms) {
  openModal({
    title: 'הוספת פעולת תחזוקה',
    content: `
      <form id="maint-form">
        <div class="form-group">
          <label class="form-label" for="mt-name">שם הפעולה *</label>
          <input type="text" id="mt-name" class="form-control" required placeholder="לדוגמה: ניקוי מסנני מזגן">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="mt-freq">תדירות</label>
            <select id="mt-freq" class="form-control">
              ${FREQUENCIES.map((f) => `<option value="${f}">${f}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="mt-next">מועד ביצוע הבא</label>
            <input type="date" id="mt-next" class="form-control" value="${todayISO()}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="mt-room">חדר</label>
          <select id="mt-room" class="form-control">
            <option value="">כללי</option>
            ${rooms.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
          </select>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="mt-cancel">ביטול</button>
      <button type="submit" form="maint-form" class="btn btn-primary">שמור</button>
    `
  });

  document.getElementById('mt-cancel')?.addEventListener('click', closeModal);
  document.getElementById('maint-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.add(STORES.MAINTENANCE_RULES, {
      name: document.getElementById('mt-name').value.trim(),
      frequency: document.getElementById('mt-freq').value,
      nextDueDate: document.getElementById('mt-next').value || todayISO(),
      roomId: document.getElementById('mt-room').value || null
    });
    closeModal();
    showToast('פעולת התחזוקה נוספה', 'success');
    renderMaintenance();
  });
}
