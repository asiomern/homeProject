import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml, sanitizeUrl } from '../utils/helpers.js';
import { toAgorot, formatCurrency } from '../utils/currency.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderEmptyState } from '../components/emptyState.js';
import { createExpenseFromShoppingItem } from '../services/budgetService.js';

const SHOPPING_STATUSES = ['נדרש', 'בבדיקה', 'בהשוואת מחירים', 'מוכן לרכישה', 'הוזמן', 'התקבל', 'נרכש', 'בוטל'];

export async function renderShopping() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [items, rooms, projects] = await Promise.all([
    db.getAll(STORES.SHOPPING_ITEMS),
    db.getAll(STORES.ROOMS),
    db.getAll(STORES.PROJECTS)
  ]);

  const totalEstimated = items
    .filter((i) => i.status !== 'נרכש' && i.status !== 'בוטל')
    .reduce((s, i) => s + (i.estimatedPriceAgorot || 0) * (i.quantity || 1), 0);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>רשימות קניות</h1>
        <p class="text-muted">סך רכישות מתוכננות: <strong>${formatCurrency(totalEstimated)}</strong></p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" id="add-shopping-btn"><i data-lucide="plus"></i> הוסף מוצר</button>
      </div>
    </div>

    ${
      items.length === 0
        ? renderEmptyState({
            icon: 'shopping-cart',
            title: 'רשימת הקניות ריקה',
            description: 'הוסיפו מוצרים נדרשים לבית, השוו מחירים וסמנו כנרכש.',
            actionHtml: `<button type="button" class="btn btn-primary" id="empty-add-shop-btn">הוסף מוצר ראשון</button>`
          })
        : `<div class="card table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>מוצר</th>
                  <th>כמות</th>
                  <th>מחיר משוער</th>
                  <th>חנות</th>
                  <th>סטטוס</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                ${items
                  .map((item) => {
                    const link = sanitizeUrl(item.url);
                    return `
                      <tr>
                        <td>
                          <strong>${escapeHtml(item.name)}</strong>
                          ${link ? ` <a href="${link}" target="_blank" rel="noopener noreferrer" class="text-muted" style="font-size:0.8rem;">(קישור)</a>` : ''}
                        </td>
                        <td>${item.quantity || 1}</td>
                        <td>${formatCurrency((item.estimatedPriceAgorot || 0) * (item.quantity || 1))}</td>
                        <td>${escapeHtml(item.store || '—')}</td>
                        <td><span class="badge ${item.status === 'נרכש' ? 'badge-success' : ''}">${escapeHtml(item.status)}</span></td>
                        <td>
                          <div style="display:flex;gap:0.25rem;">
                            ${
                              item.status !== 'נרכש'
                                ? `<button type="button" class="btn btn-secondary btn-sm" data-buy-item="${item.id}">סמן כנרכש</button>`
                                : ''
                            }
                            <button type="button" class="btn-icon" data-delete-item="${item.id}"><i data-lucide="trash-2" style="width:15px;height:15px;"></i></button>
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>`
    }
  `;

  document.getElementById('add-shopping-btn')?.addEventListener('click', () => openShoppingModal(rooms, projects));
  document.getElementById('empty-add-shop-btn')?.addEventListener('click', () => openShoppingModal(rooms, projects));

  main.querySelectorAll('[data-buy-item]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = await db.getById(STORES.SHOPPING_ITEMS, btn.dataset.buyItem);
      if (!item) return;
      const updated = await db.update(STORES.SHOPPING_ITEMS, { ...item, status: 'נרכש' });
      const expense = await createExpenseFromShoppingItem(updated);
      showToast(expense ? 'המוצר סומן כנרכש ונוצרה הוצאה' : 'המוצר סומן כנרכש', 'success');
      renderShopping();
    });
  });

  main.querySelectorAll('[data-delete-item]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await db.delete(STORES.SHOPPING_ITEMS, btn.dataset.deleteItem);
      showToast('המוצר הוסר', 'success');
      renderShopping();
    });
  });
}

function openShoppingModal(rooms, projects) {
  openModal({
    title: 'הוספת מוצר לרשימת הקניות',
    content: `
      <form id="shopping-form">
        <div class="form-group">
          <label class="form-label" for="sh-name">שם המוצר *</label>
          <input type="text" id="sh-name" class="form-control" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="sh-qty">כמות</label>
            <input type="number" id="sh-qty" class="form-control" min="1" value="1">
          </div>
          <div class="form-group">
            <label class="form-label" for="sh-price">מחיר משוער ליחידה (₪)</label>
            <input type="number" id="sh-price" class="form-control" min="0" step="0.01" value="0">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="sh-store">חנות</label>
            <input type="text" id="sh-store" class="form-control">
          </div>
          <div class="form-group">
            <label class="form-label" for="sh-status">סטטוס</label>
            <select id="sh-status" class="form-control">
              ${SHOPPING_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="sh-room">חדר</label>
            <select id="sh-room" class="form-control">
              <option value="">ללא שיוך</option>
              ${rooms.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="sh-project">פרויקט</label>
            <select id="sh-project" class="form-control">
              <option value="">ללא שיוך</option>
              ${projects.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="sh-url">קישור לרכישה</label>
          <input type="url" id="sh-url" class="form-control" placeholder="https://...">
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="sh-cancel">ביטול</button>
      <button type="submit" form="shopping-form" class="btn btn-primary">הוסף מוצר</button>
    `
  });

  document.getElementById('sh-cancel')?.addEventListener('click', closeModal);
  document.getElementById('shopping-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.add(STORES.SHOPPING_ITEMS, {
      name: document.getElementById('sh-name').value.trim(),
      quantity: parseInt(document.getElementById('sh-qty').value, 10) || 1,
      estimatedPriceAgorot: toAgorot(document.getElementById('sh-price').value),
      store: document.getElementById('sh-store').value.trim(),
      status: document.getElementById('sh-status').value,
      roomId: document.getElementById('sh-room').value || null,
      projectId: document.getElementById('sh-project').value || null,
      url: document.getElementById('sh-url').value.trim()
    });
    closeModal();
    showToast('המוצר נוסף לרשימה', 'success');
    renderShopping();
  });
}
