import { db } from '../database.js';
import { STORES } from '../config.js';
import { completeOnboarding, setState } from '../state.js';
import { navigate } from '../router.js';
import { showToast } from '../components/toast.js';
import { toAgorot } from '../utils/currency.js';

const DEFAULT_ROOMS = [
  { name: 'סלון', type: 'סלון' },
  { name: 'מטבח', type: 'מטבח' },
  { name: 'חדר שינה ראשי', type: 'חדר שינה' },
  { name: 'חדר רחצה', type: 'חדר רחצה' },
  { name: 'חדר עבודה', type: 'חדר עבודה' },
  { name: 'מרפסת', type: 'מרפסת' }
];

export async function renderOnboarding() {
  const main = document.getElementById('main-content');
  if (!main) return;

  main.innerHTML = `
    <div style="max-width:640px;margin:2rem auto;">
      <div class="card" style="padding:2rem;">
        <div style="text-align:center;margin-bottom:1.5rem;">
          <div style="width:60px;height:60px;border-radius:16px;background:var(--color-primary);color:var(--text-on-primary);display:inline-flex;align-items:center;justify-content:center;margin-bottom:0.75rem;">
            <i data-lucide="home"></i>
          </div>
          <h1>ברוכים הבאים ל-HomeFlow</h1>
          <p class="text-muted">בואו נגדיר את הבית שלכם תוך דקה כדי שתוכלו להתחיל לנהל משימות, פרויקטים, תקציב ותחזוקה.</p>
        </div>

        <form id="onboarding-form">
          <div class="form-group">
            <label class="form-label" for="ob-home-name">שם הבית</label>
            <input type="text" id="ob-home-name" class="form-control" value="הבית שלנו" required>
          </div>

          <div class="form-group">
            <label class="form-label" for="ob-property-type">סוג הנכס</label>
            <select id="ob-property-type" class="form-control">
              <option value="דירה">דירה</option>
              <option value="בית פרטי">בית פרטי</option>
              <option value="פנטהאוז">פנטהאוז</option>
              <option value="דירת גן">דירת גן</option>
              <option value="אחר">אחר</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">בחרו חדרים קיימים בבית</label>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:0.5rem;">
              ${DEFAULT_ROOMS.map(
                (r, idx) => `
                <label class="card" style="padding:0.6rem;display:flex;align-items:center;gap:0.5rem;cursor:pointer;">
                  <input type="checkbox" name="ob-rooms" value="${idx}" checked>
                  <span>${r.name}</span>
                </label>
              `
              ).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="ob-budget">תקציב חודשי/ראשוני לבית (₪, אופציונלי)</label>
            <input type="number" id="ob-budget" class="form-control" min="0" placeholder="לדוגמה: 5000">
          </div>

          <div style="display:flex;justify-content:space-between;gap:1rem;margin-top:1.5rem;">
            <button type="button" class="btn btn-secondary" id="ob-skip-btn">דלג והתחל</button>
            <button type="submit" class="btn btn-primary">סיום ומעבר לדף הבית</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('ob-skip-btn')?.addEventListener('click', async () => {
    const home = await db.add(STORES.HOMES, { name: 'הבית שלי', propertyType: 'דירה' });
    setState({ home });
    completeOnboarding();
    navigate('#/dashboard');
  });

  document.getElementById('onboarding-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('ob-home-name').value.trim() || 'הבית שלי';
    const propertyType = document.getElementById('ob-property-type').value;
    const budgetVal = document.getElementById('ob-budget').value;

    const home = await db.add(STORES.HOMES, { name, propertyType });
    setState({ home });

    const checked = Array.from(document.querySelectorAll('input[name="ob-rooms"]:checked'));
    for (const cb of checked) {
      const r = DEFAULT_ROOMS[Number(cb.value)];
      if (r) {
        await db.add(STORES.ROOMS, { name: r.name, type: r.type, archived: false });
      }
    }

    if (budgetVal && Number(budgetVal) > 0) {
      await db.add(STORES.BUDGETS, {
        name: 'תקציב הבית הכללי',
        amountAgorot: toAgorot(budgetVal),
        roomId: null,
        projectId: null
      });
    }

    await db.logActivity('home_created', `הוגדר הבית: ${name}`, home.id);
    completeOnboarding();
    showToast('הבית הוגדר בהצלחה!', 'success');
    navigate('#/dashboard');
  });
}
