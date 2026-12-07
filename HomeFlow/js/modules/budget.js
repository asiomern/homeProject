import { db } from '../database.js';
import { STORES } from '../config.js';
import { escapeHtml } from '../utils/helpers.js';
import { toAgorot, fromAgorot, formatCurrency } from '../utils/currency.js';
import { todayISO, formatDateHe } from '../utils/dates.js';
import { calculateBudgetStatus } from '../services/budgetService.js';
import { renderProgressBar } from '../components/progressBar.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function renderBudget() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [budgets, expenses, rooms] = await Promise.all([
    db.getAll(STORES.BUDGETS),
    db.getAll(STORES.EXPENSES),
    db.getAll(STORES.ROOMS)
  ]);

  const totalSpent = expenses.reduce((s, e) => s + (e.amountAgorot || 0), 0);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>תקציב והוצאות</h1>
        <p class="text-muted">סך הוצאות בפועל: <strong>${formatCurrency(totalSpent)}</strong></p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-secondary" id="add-budget-btn"><i data-lucide="plus"></i> הגדר תקציב</button>
        <button type="button" class="btn btn-primary" id="add-expense-btn"><i data-lucide="plus"></i> רישום הוצאה</button>
      </div>
    </div>

    ${
      budgets.length > 0
        ? `<div class="grid grid-2" style="margin-bottom:1.5rem;">
            ${budgets
              .map((b) => {
                const st = calculateBudgetStatus(b, expenses);
                return `
                  <div class="card">
                    <div class="card-header">
                      <h3>${escapeHtml(b.name)}</h3>
                      <span class="badge">${formatCurrency(st.spent)} / ${formatCurrency(st.planned)}</span>
                    </div>
                    ${renderProgressBar(st.percent)}
                    ${st.alert ? `<p class="text-${st.alert.type === 'error' ? 'error' : 'warning'}" style="margin-top:0.5rem;font-weight:600;">${st.alert.text}</p>` : ''}
                  </div>
                `;
              })
              .join('')}
          </div>`
        : ''
    }

    <div class="grid grid-2" style="margin-bottom:1.5rem;">
      <div class="card">
        <div class="card-header"><h3>הוצאות לפי קטגוריה</h3></div>
        <div style="max-height:260px;display:flex;justify-content:center;">
          <canvas id="expenses-chart"></canvas>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>היסטוריית הוצאות (${expenses.length})</h3></div>
        ${
          expenses.length === 0
            ? `<p class="text-muted">לא נרשמו הוצאות עדיין.</p>`
            : `<div style="display:flex;flex-direction:column;gap:0.5rem;max-height:260px;overflow-y:auto;">
                ${[...expenses]
                  .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                  .map(
                    (e) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:0.4rem;border-bottom:1px solid var(--border-color);">
                    <div>
                      <strong>${escapeHtml(e.description)}</strong>
                      <div class="text-muted" style="font-size:0.78rem;">${formatDateHe(e.date)} • ${escapeHtml(e.category || 'כללי')}</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:0.5rem;">
                      <strong>${formatCurrency(e.amountAgorot)}</strong>
                      <button type="button" class="btn-icon" data-delete-expense="${e.id}"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>
    </div>
  `;

  renderExpensesChart(expenses);

  document.getElementById('add-budget-btn')?.addEventListener('click', () => openBudgetModal());
  document.getElementById('add-expense-btn')?.addEventListener('click', () => openExpenseModal(rooms));

  main.querySelectorAll('[data-delete-expense]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await db.delete(STORES.EXPENSES, btn.dataset.deleteExpense);
      showToast('ההוצאה נמחקה', 'success');
      renderBudget();
    });
  });
}

function renderExpensesChart(expenses) {
  const canvas = document.getElementById('expenses-chart');
  if (!canvas || typeof window.Chart === 'undefined' || expenses.length === 0) return;

  const byCat = {};
  expenses.forEach((e) => {
    const cat = e.category || 'כללי';
    byCat[cat] = (byCat[cat] || 0) + fromAgorot(e.amountAgorot || 0);
  });

  new window.Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: Object.keys(byCat),
      datasets: [
        {
          data: Object.values(byCat),
          backgroundColor: ['#283C45', '#87A98D', '#D8B27A', '#39734D', '#A66B20', '#BF6B6B']
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function openBudgetModal() {
  openModal({
    title: 'הגדרת תקציב חדש',
    content: `
      <form id="budget-form">
        <div class="form-group">
          <label class="form-label" for="bg-name">שם התקציב *</label>
          <input type="text" id="bg-name" class="form-control" required placeholder="לדוגמה: תקציב חודשי">
        </div>
        <div class="form-group">
          <label class="form-label" for="bg-amount">סכום מתוכנן (₪) *</label>
          <input type="number" id="bg-amount" class="form-control" min="1" required>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="bg-cancel">ביטול</button>
      <button type="submit" form="budget-form" class="btn btn-primary">שמור תקציב</button>
    `
  });

  document.getElementById('bg-cancel')?.addEventListener('click', closeModal);
  document.getElementById('budget-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.add(STORES.BUDGETS, {
      name: document.getElementById('bg-name').value.trim(),
      amountAgorot: toAgorot(document.getElementById('bg-amount').value)
    });
    closeModal();
    showToast('התקציב נשמר', 'success');
    renderBudget();
  });
}

function openExpenseModal(rooms) {
  openModal({
    title: 'רישום הוצאה',
    content: `
      <form id="expense-form">
        <div class="form-group">
          <label class="form-label" for="ex-desc">תיאור ההוצאה *</label>
          <input type="text" id="ex-desc" class="form-control" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ex-amount">סכום (₪) *</label>
            <input type="number" id="ex-amount" class="form-control" min="0.01" step="0.01" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ex-date">תאריך</label>
            <input type="date" id="ex-date" class="form-control" value="${todayISO()}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ex-cat">קטגוריה</label>
            <select id="ex-cat" class="form-control">
              <option value="רכישות">רכישות</option>
              <option value="תחזוקה">תחזוקה</option>
              <option value="שיפוץ">שיפוץ</option>
              <option value="ניקיון">ניקיון</option>
              <option value="אחר">אחר</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="ex-room">חדר</label>
            <select id="ex-room" class="form-control">
              <option value="">כללי</option>
              ${rooms.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </div>
        </div>
      </form>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="ex-cancel">ביטול</button>
      <button type="submit" form="expense-form" class="btn btn-primary">רשום הוצאה</button>
    `
  });

  document.getElementById('ex-cancel')?.addEventListener('click', closeModal);
  document.getElementById('expense-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const exp = await db.add(STORES.EXPENSES, {
      description: document.getElementById('ex-desc').value.trim(),
      amountAgorot: toAgorot(document.getElementById('ex-amount').value),
      date: document.getElementById('ex-date').value || todayISO(),
      category: document.getElementById('ex-cat').value,
      roomId: document.getElementById('ex-room').value || null
    });
    await db.logActivity('expense_created', `נרשמה הוצאה: ${exp.description}`, exp.id);
    closeModal();
    showToast('ההוצאה נרשמה', 'success');
    renderBudget();
  });
}
