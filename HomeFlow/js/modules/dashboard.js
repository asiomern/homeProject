import { db } from '../database.js';
import { STORES } from '../config.js';
import { getGreetingHe, getTodayFullHe, isOverdue, isToday, formatDateTimeHe } from '../utils/dates.js';
import { formatCurrency } from '../utils/currency.js';
import { escapeHtml } from '../utils/helpers.js';
import { renderProgressBar } from '../components/progressBar.js';
import { calculateBudgetStatus } from '../services/budgetService.js';

export async function renderDashboard() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const [tasks, projects, maintenance, budgets, expenses, shoppingItems, activity] = await Promise.all([
    db.getAll(STORES.TASKS),
    db.getAll(STORES.PROJECTS),
    db.getAll(STORES.MAINTENANCE_RULES),
    db.getAll(STORES.BUDGETS),
    db.getAll(STORES.EXPENSES),
    db.getAll(STORES.SHOPPING_ITEMS),
    db.getAll(STORES.ACTIVITY_LOG)
  ]);

  const activeTasks = tasks.filter((t) => !t.archived);
  const openTasks = activeTasks.filter((t) => t.status !== 'הושלמה' && t.status !== 'בוטלה');
  const todayTasks = openTasks.filter((t) => isToday(t.dueDate));
  const overdueTasks = openTasks.filter((t) => isOverdue(t.dueDate));
  const completedTasks = activeTasks.filter((t) => t.status === 'הושלמה');
  const activeProjects = projects.filter((p) => !p.archived && p.status !== 'הושלם' && p.status !== 'בוטל');
  const upcomingMaint = maintenance.filter((m) => m.nextDueDate);
  const plannedPurchases = shoppingItems.filter((i) => i.status !== 'נרכש' && i.status !== 'בוטל');

  const mainBudget = budgets.find((b) => !b.roomId && !b.projectId) || budgets[0];
  const budgetInfo = mainBudget ? calculateBudgetStatus(mainBudget, expenses) : null;
  const totalSpent = expenses.reduce((s, e) => s + (e.amountAgorot || 0), 0);

  const recentActivity = [...activity]
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 6);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>${getGreetingHe()}! 👋</h1>
        <p class="text-muted">${getTodayFullHe()}</p>
      </div>
      <div class="page-header-actions">
        <a href="#/tasks" class="btn btn-primary btn-sm"><i data-lucide="plus"></i> משימה חדשה</a>
        <a href="#/projects/new" class="btn btn-secondary btn-sm"><i data-lucide="folder-plus"></i> פרויקט חדש</a>
        <a href="#/rooms" class="btn btn-secondary btn-sm"><i data-lucide="door-open"></i> הוספת חדר</a>
        <a href="#/shopping" class="btn btn-secondary btn-sm"><i data-lucide="shopping-cart"></i> רשימת קניות</a>
        <a href="#/budget" class="btn btn-secondary btn-sm"><i data-lucide="wallet"></i> רישום הוצאה</a>
      </div>
    </div>

    <div class="grid grid-4" style="margin-bottom:1.5rem;">
      <div class="card stat-card">
        <div class="stat-icon"><i data-lucide="check-square"></i></div>
        <div>
          <div class="stat-value">${openTasks.length}</div>
          <div class="stat-label">משימות פתוחות</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon" style="color:var(--color-warning);"><i data-lucide="clock"></i></div>
        <div>
          <div class="stat-value">${todayTasks.length}</div>
          <div class="stat-label">משימות להיום</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon" style="color:var(--color-error);"><i data-lucide="alert-circle"></i></div>
        <div>
          <div class="stat-value">${overdueTasks.length}</div>
          <div class="stat-label">משימות באיחור</div>
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon" style="color:var(--color-secondary);"><i data-lucide="folder-kanban"></i></div>
        <div>
          <div class="stat-value">${activeProjects.length}</div>
          <div class="stat-label">פרויקטים פעילים</div>
        </div>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:1.5rem;">
      <div class="card">
        <div class="card-header">
          <h3>מצב התקציב</h3>
          <a href="#/budget" class="btn btn-secondary btn-sm">לניהול תקציב</a>
        </div>
        ${
          budgetInfo
            ? `
          <p style="margin-bottom:0.75rem;">נוצלו <strong>${formatCurrency(budgetInfo.spent)}</strong> מתוך <strong>${formatCurrency(budgetInfo.planned)}</strong></p>
          ${renderProgressBar(budgetInfo.percent)}
          ${budgetInfo.alert ? `<p class="text-${budgetInfo.alert.type === 'error' ? 'error' : 'warning'}" style="margin-top:0.5rem;font-weight:600;">${budgetInfo.alert.text}</p>` : ''}
        `
            : `<p class="text-muted">סך הוצאות שנרשמו: <strong>${formatCurrency(totalSpent)}</strong>. ניתן להגדיר תקציב במסך התקציב.</p>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <h3>סיכום מהיר</h3>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.6rem;">
          <div style="display:flex;justify-content:space-between;">
            <span class="text-muted">משימות שהושלמו</span>
            <strong>${completedTasks.length}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span class="text-muted">פעולות תחזוקה מתוכננות</span>
            <strong>${upcomingMaint.length}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span class="text-muted">רכישות מתוכננות</span>
            <strong>${plannedPurchases.length}</strong>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>פעילות אחרונה</h3>
      </div>
      ${
        recentActivity.length === 0
          ? `<p class="text-muted">עדיין לא נרשמה פעילות במערכת.</p>`
          : `<div style="display:flex;flex-direction:column;gap:0.65rem;">
              ${recentActivity
                .map(
                  (act) => `
                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);padding-bottom:0.5rem;">
                  <span>${escapeHtml(act.description)}</span>
                  <span class="text-muted" style="font-size:0.8rem;">${formatDateTimeHe(act.createdAt)}</span>
                </div>
              `
                )
                .join('')}
            </div>`
      }
    </div>
  `;
}
