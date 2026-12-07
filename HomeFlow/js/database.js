import { APP_CONFIG, STORES } from './config.js';
import { generateId } from './utils/helpers.js';
import { nowISO } from './utils/dates.js';

let dbInstance = null;

/**
 * Initialize and open IndexedDB HomeFlowDB
 * @returns {Promise<IDBDatabase>}
 */
export function initDB() {
  if (dbInstance) return Promise.resolve(dbInstance);

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(APP_CONFIG.dbName, APP_CONFIG.dbVersion);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      const storeConfigs = [
        { name: STORES.HOMES, indexes: [] },
        { name: STORES.ROOMS, indexes: ['type', 'archived', 'name'] },
        { name: STORES.TASKS, indexes: ['roomId', 'projectId', 'status', 'priority', 'dueDate', 'category', 'archived'] },
        { name: STORES.PROJECTS, indexes: ['status', 'type', 'dueDate', 'archived'] },
        { name: STORES.PROJECT_TEMPLATES, indexes: ['type'] },
        { name: STORES.SHOPPING_LISTS, indexes: ['name'] },
        { name: STORES.SHOPPING_ITEMS, indexes: ['listId', 'roomId', 'projectId', 'status'] },
        { name: STORES.EXPENSES, indexes: ['roomId', 'projectId', 'category', 'date', 'shoppingItemId'] },
        { name: STORES.BUDGETS, indexes: ['roomId', 'projectId'] },
        { name: STORES.MAINTENANCE_RULES, indexes: ['roomId', 'inventoryId', 'nextDueDate'] },
        { name: STORES.MAINTENANCE_HISTORY, indexes: ['ruleId', 'completedAt'] },
        { name: STORES.INVENTORY, indexes: ['roomId', 'category', 'status'] },
        { name: STORES.IDEAS, indexes: ['roomId', 'favorite', 'archived'] },
        { name: STORES.PROFESSIONALS, indexes: ['category', 'name'] },
        { name: STORES.ATTACHMENTS, indexes: ['entityType', 'entityId'] },
        { name: STORES.ACTIVITY_LOG, indexes: ['type', 'createdAt'] },
        { name: STORES.NOTIFICATIONS, indexes: ['read', 'createdAt'] },
        { name: STORES.CATEGORIES, indexes: ['group'] }
      ];

      storeConfigs.forEach(({ name, indexes }) => {
        let store;
        if (!db.objectStoreNames.contains(name)) {
          store = db.createObjectStore(name, { keyPath: 'id' });
        } else {
          store = event.target.transaction.objectStore(name);
        }
        indexes.forEach((idx) => {
          if (!store.indexNames.contains(idx)) {
            store.createIndex(idx, idx, { unique: false });
          }
        });
      });
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      dbInstance.onversionchange = () => {
        dbInstance.close();
        dbInstance = null;
      };
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      console.error('IndexedDB error:', event.target.error);
      reject(event.target.error);
    };
  });
}

async function getStore(storeName, mode = 'readonly') {
  const db = await initDB();
  const tx = db.transaction(storeName, mode);
  return tx.objectStore(storeName);
}

export const db = {
  async getAll(storeName) {
    try {
      const store = await getStore(storeName, 'readonly');
      return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.error(`db.getAll(${storeName}) failed:`, err);
      return [];
    }
  },

  async getById(storeName, id) {
    if (!id) return null;
    try {
      const store = await getStore(storeName, 'readonly');
      return new Promise((resolve, reject) => {
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.error(`db.getById(${storeName}, ${id}) failed:`, err);
      return null;
    }
  },

  async getByIndex(storeName, indexName, value) {
    try {
      const store = await getStore(storeName, 'readonly');
      const index = store.index(indexName);
      return new Promise((resolve, reject) => {
        const req = index.getAll(value);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.error(`db.getByIndex(${storeName}, ${indexName}) failed:`, err);
      return [];
    }
  },

  async add(storeName, data) {
    const now = nowISO();
    const record = {
      ...data,
      id: data.id || generateId(),
      createdAt: data.createdAt || now,
      updatedAt: now
    };
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.add(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  },

  async update(storeName, data) {
    if (!data || !data.id) throw new Error('Update requires record id');
    const existing = await this.getById(storeName, data.id);
    const record = {
      ...(existing || {}),
      ...data,
      createdAt: existing?.createdAt || data.createdAt || nowISO(),
      updatedAt: nowISO()
    };
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  },

  async delete(storeName, id) {
    if (!id) return false;
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  },

  async clearStore(storeName) {
    const store = await getStore(storeName, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  },

  async logActivity(type, description, entityId = null) {
    try {
      return await this.add(STORES.ACTIVITY_LOG, {
        type,
        description,
        entityId
      });
    } catch (err) {
      console.error('Failed to log activity:', err);
    }
  }
};
