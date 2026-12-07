import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { toAgorot, formatCurrency } from '../utils/currency.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderEmptyState } from '../components/emptyState.js';
import { navigate } from '../router.js';

export async function renderIdeas() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [ideas, rooms] = await Promise.all([
    db.getAll(STORES.IDEAS),
    db.getAll(STORES.ROOMS)
  ]);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>רעיונות והשראה</h1>
        <p class="text-muted">שמירת רעיונות לשדרוג ועיצוב הבית והמרתם לפרויקטים</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" id="add-idea-btn"><i data-lucide="plus"></i> רעיון חדש</button>
      </div>
    </div>

    ${
      ideas.length === 0
        ? renderEmptyState({
            icon: 'lightbulb',
            title: 'אין רעיונות שמורים עדיין',
            description: 'שמרו רעיונות עתידיים לבית והמירו אותם למשימה או לפרויקט כשתהיו מוכנים.',
            actionHtml: `<button type="button" class="btn btn-primary" id="empty-add-idea-btn">שמור רעיון ראשון</button>`
          })
        : `<div class="grid grid-3">
            ${ideas
              .map(
                (idea) => `
              <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:start;">
                    <h3>${escapeHtml(idea.title)}</h3>
                    <button type="button" class="btn-icon" data-fav-idea="${idea.id}">
                      <i data-lucide="star" style="width:16px;height:16px;color:${idea.favorite ? 'var(--color-accent)' : 'var(--text-muted)'};"></i>
                    </button>
                  </div>
                  <p class="text-muted" style="font-size:0.86rem;margin-top:0.4rem;">${escapeHtml(idea.description || '')}</p>
                  ${idea.estimatedBudgetAgorot ? `<p style="font-size:0.82rem;margin-top:0.4rem;">תקציב משוער: <strong>${formatCurrency(idea.estimatedBudgetAgorot)}</strong></p>` : ''}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:0.75rem;">
                  <button type="button" class="btn btn-secondary btn-sm" data-convert-project="${idea.id}">המר לפרויקט</button>
                  <button type="button" class="btn-icon" data-del-idea="${idea.id}"><i data-lucide="trash-2" style="width:15px;height:15px;"></i></button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>`
    }
  `;

  document.getElementById('add-idea-btn')?.addEventListener('click', () => openIdeaModal(rooms));
  document.getElementById('empty-add-idea-btn')?.addEventListener('click', () => openIdeaModal(rooms));

  main.querySelectorAll('[data-fav-idea]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idea = await db.getById(STORES.IDEAS, btn.dataset.favIdea);
      if (idea) {
        await db.update(STORES.IDEAS, { ...idea, favorite: !idea.favorite });
        renderIdeas();
      }
    });
  });

  main.querySelectorAll('[data-convert-project]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idea = await db.getById(STORES.IDEAS, btn.dataset.convertProject);
      if (!idea) return;
      const project = await db.add(STORES.PROJECTS, {
        name: idea.title,
        goal: idea.description || '',
        roomIds: idea.roomId ? [idea.roomId] : [],
        budgetAgorot: idea.estimatedBudgetAgorot || 0,
        status: 'רעיון',
        archived: false
      });
      showToast('הרעיון הומר לפרויקט!', 'success');
      navigate(`#/projects/${project.id}`);
    });
  });

  main.querySelectorAll('[data-del-idea]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await db.delete(STORES.IDEAS, btn.dataset.delIdea);
      showToast('הרעיון נמחק', 'success');
      renderIdeas();
    });
  });
}

function openIdeaModal(rooms) {
  openModal({
    title: 'שמירת רעיון חדש',
    content: `
      <form id="idea-form">
        <div class="form-group">
          <label class="form-label" for="id-title">שם הרעיון *</label>
          <input type="text" id="id-title" class="form-control" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="id-room">חדר</label>
            <select id="id-room" class="form-control">
              <option value="">כללי</option>
              ${rooms.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="id-budget">תקציב משוער (₪)</label>
            <input type="number" id="id-budget" class="form-control" min="0">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="id-desc">תיאור</label>
          <textarea id="id-desc" class="form-control" rows="3"></textarea>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="id-cancel">ביטול</button>
      <button type="submit" form="idea-form" class="btn btn-primary">שמור רעיון</button>
    `
  });

  document.getElementById('id-cancel')?.addEventListener('click', closeModal);
  document.getElementById('idea-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.add(STORES.IDEAS, {
      title: document.getElementById('id-title').value.trim(),
      roomId: document.getElementById('id-room').value || null,
      estimatedBudgetAgorot: toAgorot(document.getElementById('id-budget').value),
      description: document.getElementById('id-desc').value.trim(),
      favorite: false
    });
    closeModal();
    showToast('הרעיון נשמר', 'success');
    renderIdeas();
  });
}
