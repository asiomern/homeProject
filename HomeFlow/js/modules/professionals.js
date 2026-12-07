import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderEmptyState } from '../components/emptyState.js';

const PRO_CATEGORIES = ['חשמלאי', 'אינסטלטור', 'נגר', 'צבעי', 'הנדימן', 'טכנאי מזגנים', 'טכנאי מכשירי חשמל', 'חברת ניקיון', 'מעצב פנים', 'קבלן שיפוצים', 'ספקים וחנויות'];

export async function renderProfessionals() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const pros = await db.getAll(STORES.PROFESSIONALS);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>בעלי מקצוע</h1>
        <p class="text-muted">מאגר אנשי מקצוע, ספקים ופרטי התקשרות</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" id="add-pro-btn"><i data-lucide="plus"></i> הוסף בעל מקצוע</button>
      </div>
    </div>

    ${
      pros.length === 0
        ? renderEmptyState({
            icon: 'users',
            title: 'אין בעלי מקצוע שמורים',
            description: 'שמרו פרטי חשמלאי, אינסטלטור, נגר או ספקים מומלצים.',
            actionHtml: `<button type="button" class="btn btn-primary" id="empty-add-pro-btn">הוסף בעל מקצוע</button>`
          })
        : `<div class="grid grid-3">
            ${pros
              .map(
                (p) => `
              <div class="card">
                <div class="card-header">
                  <h3>${escapeHtml(p.name)}</h3>
                  <span class="badge">${escapeHtml(p.category)}</span>
                </div>
                ${p.phone ? `<p style="font-size:0.9rem;">טלפון: <a href="tel:${escapeHtml(p.phone)}">${escapeHtml(p.phone)}</a></p>` : ''}
                ${p.notes ? `<p class="text-muted" style="font-size:0.84rem;margin-top:0.35rem;">${escapeHtml(p.notes)}</p>` : ''}
                <div style="display:flex;justify-content:flex-end;margin-top:0.75rem;">
                  <button type="button" class="btn-icon" data-del-pro="${p.id}"><i data-lucide="trash-2" style="width:15px;height:15px;"></i></button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>`
    }
  `;

  document.getElementById('add-pro-btn')?.addEventListener('click', openProModal);
  document.getElementById('empty-add-pro-btn')?.addEventListener('click', openProModal);
  main.querySelectorAll('[data-del-pro]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await db.delete(STORES.PROFESSIONALS, btn.dataset.delPro);
      showToast('בעל המקצוע נמחק', 'success');
      renderProfessionals();
    });
  });
}

function openProModal() {
  openModal({
    title: 'הוספת בעל מקצוע',
    content: `
      <form id="pro-form">
        <div class="form-group">
          <label class="form-label" for="pr-name">שם *</label>
          <input type="text" id="pr-name" class="form-control" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pr-cat">תחום מקצועי</label>
            <select id="pr-cat" class="form-control">${PRO_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="pr-phone">טלפון</label>
            <input type="tel" id="pr-phone" class="form-control">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="pr-notes">הערות</label>
          <textarea id="pr-notes" class="form-control" rows="2"></textarea>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="pr-cancel">ביטול</button>
      <button type="submit" form="pro-form" class="btn btn-primary">שמור</button>
    `
  });

  document.getElementById('pr-cancel')?.addEventListener('click', closeModal);
  document.getElementById('pro-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.add(STORES.PROFESSIONALS, {
      name: document.getElementById('pr-name').value.trim(),
      category: document.getElementById('pr-cat').value,
      phone: document.getElementById('pr-phone').value.trim(),
      notes: document.getElementById('pr-notes').value.trim()
    });
    closeModal();
    showToast('בעל המקצוע נשמר', 'success');
    renderProfessionals();
  });
}
