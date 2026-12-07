import { db } from '../database.js';
import { STORES } from '../config.js';

export async function globalSearch(query) {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  const [rooms, tasks, projects, items, inventory, professionals, ideas] = await Promise.all([
    db.getAll(STORES.ROOMS),
    db.getAll(STORES.TASKS),
    db.getAll(STORES.PROJECTS),
    db.getAll(STORES.SHOPPING_ITEMS),
    db.getAll(STORES.INVENTORY),
    db.getAll(STORES.PROFESSIONALS),
    db.getAll(STORES.IDEAS)
  ]);

  const match = (text) => text && String(text).toLowerCase().includes(q);

  return [
    {
      label: 'חדרים',
      items: rooms
        .filter((r) => !r.archived && (match(r.name) || match(r.type) || match(r.description)))
        .map((r) => ({ title: r.name, sub: r.type, hash: `#/rooms/${r.id}` }))
    },
    {
      label: 'משימות',
      items: tasks
        .filter((t) => !t.archived && (match(t.title) || match(t.description) || match(t.category)))
        .map((t) => ({ title: t.title, sub: t.status, hash: `#/tasks/${t.id}` }))
    },
    {
      label: 'פרויקטים',
      items: projects
        .filter((p) => !p.archived && (match(p.name) || match(p.description) || match(p.type)))
        .map((p) => ({ title: p.name, sub: p.status, hash: `#/projects/${p.id}` }))
    },
    {
      label: 'רשימות קניות',
      items: items
        .filter((i) => match(i.name) || match(i.store) || match(i.category))
        .map((i) => ({ title: i.name, sub: i.status, hash: '#/shopping' }))
    },
    {
      label: 'מלאי ביתי',
      items: inventory
        .filter((i) => match(i.name) || match(i.brand) || match(i.category))
        .map((i) => ({ title: i.name, sub: i.status, hash: '#/inventory' }))
    },
    {
      label: 'בעלי מקצוע',
      items: professionals
        .filter((p) => match(p.name) || match(p.category) || match(p.notes))
        .map((p) => ({ title: p.name, sub: p.category, hash: '#/professionals' }))
    },
    {
      label: 'רעיונות והשראה',
      items: ideas
        .filter((i) => !i.archived && (match(i.title) || match(i.description)))
        .map((i) => ({ title: i.title, sub: i.category || 'רעיון', hash: '#/ideas' }))
    }
  ];
}
