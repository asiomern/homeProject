import { APP_CONFIG } from '../config.js';
import { getState, toggleTheme } from '../state.js';
import { exportBackupJSON, importBackupJSON } from '../services/backupService.js';
import { showToast } from '../components/toast.js';
import { confirmDialog } from '../components/modal.js';
import { formatDateTimeHe } from '../utils/dates.js';

export async function renderSettings() {
  const main = document.getElementById('main-content');
  if (!main) return;

  const { theme } = getState();
  const lastBackup = localStorage.getItem(APP_CONFIG.storageKeys.lastBackup);

  main.innerHTML = `
    <div class="page-header">
      <div>
        <h1>הגדרות וגיבוי</h1>
        <p class="text-muted">ניהול תצוגה, גיבוי ושחזור נתונים</p>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-header"><h3>תצוגה וממשק</h3></div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <strong>מצב תצוגה (בהיר / כהה)</strong>
            <p class="text-muted" style="font-size:0.85rem;">מצב נוכחי: ${theme === 'dark' ? 'כהה' : 'בהיר'}</p>
          </div>
          <button type="button" class="btn btn-secondary" id="settings-theme-btn">החלף מצב</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>גיבוי ושחזור (JSON)</h3></div>
        <p class="text-muted" style="font-size:0.85rem;margin-bottom:1rem;">
          גיבוי אחרון: <strong>${lastBackup ? formatDateTimeHe(lastBackup) : 'טרם בוצע גיבוי'}</strong>
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
          <button type="button" class="btn btn-primary" id="export-backup-btn"><i data-lucide="download"></i> ייצוא גיבוי</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            <i data-lucide="upload"></i> ייבוא מגיבוי
            <input type="file" id="import-backup-input" accept=".json" style="display:none;">
          </label>
        </div>
        <p class="text-muted" style="font-size:0.78rem;margin-top:1rem;">
          הערה: כל הנתונים נשמרים מקומית בדפדפן שלך בלבד. ניקוי נתוני הדפדפן עלול למחוק מידע שלא גובה.
        </p>
      </div>
    </div>
  `;

  document.getElementById('settings-theme-btn')?.addEventListener('click', () => {
    toggleTheme();
    renderSettings();
  });

  document.getElementById('export-backup-btn')?.addEventListener('click', async () => {
    const json = await exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `homeflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('קובץ הגיבוי הורד בהצלחה', 'success');
    renderSettings();
  });

  document.getElementById('import-backup-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await confirmDialog({
      title: 'שחזור מגיבוי',
      message: 'שחזור מגיבוי יחליף את הנתונים הקיימים. האם להמשיך?',
      confirmText: 'שחזר נתונים'
    });
    if (!ok) return;

    try {
      const text = await file.text();
      await importBackupJSON(text);
      showToast('הנתונים שוחזרו בהצלחה! מרענן...', 'success');
      setTimeout(() => window.location.reload(), 800);
    } catch (err) {
      showToast(err.message || 'שגיאה בייבוא הקובץ', 'error');
    }
  });
}
