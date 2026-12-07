import { initDB, db } from './database.js';
import { STORES } from './config.js';
import { getState, setState, setTheme, subscribe } from './state.js';
import { registerRoute, initRouter } from './router.js';
import { renderSidebar } from './components/sidebar.js';
import { renderNavbar } from './components/navbar.js';

import { renderOnboarding } from './modules/onboarding.js';
import { renderDashboard } from './modules/dashboard.js';
import { renderRooms, renderRoomDetail } from './modules/rooms.js';
import { renderTasks, renderTaskDetail } from './modules/tasks.js';
import { renderProjects, renderNewProjectWizard, renderProjectDetail } from './modules/projects.js';
import { renderCalendar } from './modules/calendar.js';
import { renderShopping } from './modules/shopping.js';
import { renderBudget } from './modules/budget.js';
import { renderMaintenance } from './modules/maintenance.js';
import { renderInventory } from './modules/inventory.js';
import { renderIdeas } from './modules/ideas.js';
import { renderProfessionals } from './modules/professionals.js';
import { renderSettings } from './modules/settings.js';

async function bootstrap() {
  setTheme(getState().theme);

  try {
    await initDB();
    const homes = await db.getAll(STORES.HOMES);
    if (homes.length > 0) {
      setState({ home: homes[0] });
    }
  } catch (err) {
    console.error('Database initialization failed:', err);
  }

  registerRoute('#/onboarding', renderOnboarding);
  registerRoute('#/dashboard', renderDashboard);
  registerRoute('#/rooms', renderRooms);
  registerRoute('#/rooms/:id', renderRoomDetail);
  registerRoute('#/tasks', renderTasks);
  registerRoute('#/tasks/:id', renderTaskDetail);
  registerRoute('#/projects', renderProjects);
  registerRoute('#/projects/new', renderNewProjectWizard);
  registerRoute('#/projects/:id', renderProjectDetail);
  registerRoute('#/calendar', renderCalendar);
  registerRoute('#/shopping', renderShopping);
  registerRoute('#/budget', renderBudget);
  registerRoute('#/maintenance', renderMaintenance);
  registerRoute('#/inventory', renderInventory);
  registerRoute('#/ideas', renderIdeas);
  registerRoute('#/professionals', renderProfessionals);
  registerRoute('#/settings', renderSettings);

  renderSidebar();
  renderNavbar();

  subscribe(() => {
    renderSidebar();
  });

  initRouter();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('ServiceWorker registration failed:', err);
    });
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
