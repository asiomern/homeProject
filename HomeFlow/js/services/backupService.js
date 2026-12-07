import { db, initDB } from '../database.js';
import { APP_CONFIG, STORES } from '../config.js';
import { nowISO } from '../utils/dates.js';

export async function exportBackupJSON() {
  const data = {};
  for (const storeName of Object.values(STORES)) {
    if (storeName === STORES.ATTACHMENTS) {
      // Skip raw blobs or encode if small; keep metadata
      const atts = await db.getAll(storeName);
      data[storeName] = atts.map((a) => ({ ...a, blob: undefined, thumbnail: undefined }));
    } else {
      data[storeName] = await db.getAll(storeName);
    }
  }

  const backup = {
    appName: APP_CONFIG.name,
    appVersion: APP_CONFIG.version,
    dbVersion: APP_CONFIG.dbVersion,
    exportedAt: nowISO(),
    settings: {
      theme: localStorage.getItem(APP_CONFIG.storageKeys.theme) || 'light',
      onboardingDone: localStorage.getItem(APP_CONFIG.storageKeys.onboardingDone) === 'true'
    },
    data
  };

  localStorage.setItem(APP_CONFIG.storageKeys.lastBackup, backup.exportedAt);
  await db.logActivity('backup_exported', 'בוצע ייצוא גיבוי מלא');
  return JSON.stringify(backup, null, 2);
}

export async function importBackupJSON(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('קובץ הגיבוי אינו בפורמט JSON תקין.');
  }

  if (!parsed || parsed.appName !== APP_CONFIG.name || !parsed.data) {
    throw new Error('קובץ הגיבוי אינו תואם למבנה של HomeFlow.');
  }

  const database = await initDB();
  const storeNames = Object.values(STORES).filter((s) => database.objectStoreNames.contains(s));

  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeNames, 'readwrite');
    tx.oncomplete = () => {
      if (parsed.settings?.theme) {
        localStorage.setItem(APP_CONFIG.storageKeys.theme, parsed.settings.theme);
      }
      if (parsed.settings?.onboardingDone) {
        localStorage.setItem(APP_CONFIG.storageKeys.onboardingDone, 'true');
      }
      resolve(true);
    };
    tx.onerror = () => reject(tx.error || new Error('שגיאה בשחזור הנתונים'));

    storeNames.forEach((storeName) => {
      const store = tx.objectStore(storeName);
      store.clear();
      const records = parsed.data[storeName] || [];
      records.forEach((rec) => {
        if (rec && rec.id) {
          store.put(rec);
        }
      });
    });
  });
}
