export const APP_CONFIG = {
  name: 'HomeFlow',
  version: '2.0.0',
  dbName: 'HomeFlowDB',
  dbVersion: 1,
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedFileTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  storageKeys: {
    theme: 'homeflow_theme',
    onboardingDone: 'homeflow_onboarding_done',
    lastBackup: 'homeflow_last_backup',
    settings: 'homeflow_settings'
  }
};

export const STORES = {
  HOMES: 'homes',
  ROOMS: 'rooms',
  TASKS: 'tasks',
  PROJECTS: 'projects',
  PROJECT_TEMPLATES: 'projectTemplates',
  SHOPPING_LISTS: 'shoppingLists',
  SHOPPING_ITEMS: 'shoppingItems',
  EXPENSES: 'expenses',
  BUDGETS: 'budgets',
  MAINTENANCE_RULES: 'maintenanceRules',
  MAINTENANCE_HISTORY: 'maintenanceHistory',
  INVENTORY: 'inventory',
  IDEAS: 'ideas',
  PROFESSIONALS: 'professionals',
  ATTACHMENTS: 'attachments',
  ACTIVITY_LOG: 'activityLog',
  NOTIFICATIONS: 'notifications',
  CATEGORIES: 'categories'
};

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'דף הבית', hash: '#/dashboard', icon: 'home' },
  { id: 'rooms', label: 'החדרים שלי', hash: '#/rooms', icon: 'door-open' },
  { id: 'tasks', label: 'משימות', hash: '#/tasks', icon: 'check-square' },
  { id: 'projects', label: 'פרויקטים', hash: '#/projects', icon: 'folder-kanban' },
  { id: 'calendar', label: 'לוח שנה', hash: '#/calendar', icon: 'calendar' },
  { id: 'shopping', label: 'רשימות קניות', hash: '#/shopping', icon: 'shopping-cart' },
  { id: 'budget', label: 'תקציב והוצאות', hash: '#/budget', icon: 'wallet' },
  { id: 'maintenance', label: 'תחזוקה', hash: '#/maintenance', icon: 'wrench' },
  { id: 'inventory', label: 'מלאי ביתי', hash: '#/inventory', icon: 'package' },
  { id: 'ideas', label: 'רעיונות והשראה', hash: '#/ideas', icon: 'lightbulb' },
  { id: 'professionals', label: 'בעלי מקצוע', hash: '#/professionals', icon: 'users' },
  { id: 'settings', label: 'הגדרות', hash: '#/settings', icon: 'settings' }
];
