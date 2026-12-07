import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { formatDateHe } from '../utils/dates.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderEmptyState } from '../components/emptyState.js';

const INV_CATEGORIES = ['ריהוט', 'מוצרי חשמל', 'כלי מטבח', 'אלקטרוניקה', 'כלי עבודה', 'ציוד ניקיון', 'ציוד גינה', 'ציוד אחסון', 'פריטי נוי', 'ציוד כללי'];
const INV_STATUSES = ['תקין', 'דורש תחזוקה', 'דורש תיקון', 'מיועד להחלפה', 'מיועד למסירה', 'אינו בשימוש', 'נמסר או נזרק'];

export async function renderInventory() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [items, rooms] = await Promise.all([
    db.getAll(STORES.INVENTORY),
    db.getAll(STORES.ROOMS)
  ]);
  const roomMap = Object.fromEntries(rooms.map((r) => [r.id, r.name]));

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>מלאי ביתי</h1>
        <p class="text-muted">ניהול ריהוט, מכשירי חשמל, אחריות וציוד בבית</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" id="add-inv-btn"><i data-lucide="plus"></i> הוסף פריט</button>
      </div>
    </div>

    ${
      items.length === 0
        ? renderEmptyState({
            icon: 'package',
            title: 'המלאי הביתי ריק',
            description: 'תעדו מכשירי חשמל, ריהוט ותאריכי אחריות במקום אחד.',
            actionHtml: `<button type="button" class="btn btn-primary" id="empty-add-inv-btn">הוסף פריט ראשון</button>`
          })
        : `<div class="card table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>פריט</th>
                  <th>קטגוריה</th>
                  <th>חדר</th>
                  <th>סטטוס</th>
                  <th>תום אחריות</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                ${items
                  .map(
                    (i) => `
                  <tr>
                    <td><strong>${escapeHtml(i.name)}</strong> ${i.brand ? `<span class="text-muted">(${escapeHtml(i.brand)})</span>` : ''}</td>
                    <td>${escapeHtml(i.category || 'כללי')}</td>
                    <td>${escapeHtml(roomMap[i.roomId] || '—')}</td>
                    <td><span class="badge">${escapeHtml(i.status || 'תקין')}</span></td>
                    <td>${formatDateHe(i.warrantyEnd)}</td>
                    <td><button type="button" class="btn-icon" data-del-inv="${i.id}"><i data-lucide="trash-2" style="width:15px;height:15px;"></i></button></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>`
    }
  `;

  document.getElementById('add-inv-btn')?.addEventListener('click', () => openInvModal(rooms));
  document.getElementById('empty-add-inv-btn')?.addEventListener('click', () => openInvModal(rooms));
  main.querySelectorAll('[data-del-inv]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await db.delete(STORES.INVENTORY, btn.dataset.delInv);
      showToast('הפריט נמחק', 'success');
      renderInventory();
    });
  });
}

function openInvModal(rooms) {
  openModal({
    title: 'הוספת פריט למלאי',
    content: `
      <form id="inv-form">
        <div class="form-group">
          <label class="form-label" for="iv-name">שם הפריט *</label>
          <input type="text" id="iv-name" class="form-control" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="iv-cat">קטגוריה</label>
            <select id="iv-cat" class="form-control">${INV_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="iv-room">חדר</label>
            <select id="iv-room" class="form-control">
              <option value="">כללי</option>
              ${rooms.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="iv-brand">יצרן / מותג</label>
            <input type="text" id="iv-brand" class="form-control">
          </div>
          <div class="form-group">
            <label class="form-label" for="iv-status">סטטוס</label>
            <select id="iv-status" class="form-control">${INV_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="iv-war">תום אחריות</label>
            <input type="date" id="iv-war" class="form-control">
          </div>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="iv-cancel">ביטול</button>
      <button type="submit" form="inv-form" class="btn btn-primary">שמור פריט</button>
    `
  });

  document.getElementById('iv-cancel')?.addEventListener('click', closeModal);
  document.getElementById('inv-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.add(STORES.INVENTORY, {
      name: document.getElementById('iv-name').value.trim(),
      category: document.getElementById('iv-cat').value,
      roomId: document.getElementById('iv-room').value || null,
      brand: document.getElementById('iv-brand').value.trim(),
      status: document.getElementById('iv-status').value,
      warrantyEnd: document.getElementById('iv-war').value || null
    });
    closeModal();
    showToast('הפריט נוסף למלאי', 'success');
    renderInventory();
  });
}
