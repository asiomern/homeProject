import { NAV_ITEMS } from '../config.js';
import { getState } from '../state.js';

export function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  const mobileNav = document.getElementById('mobile-nav');
  if (!sidebar) return;

  const { currentRoute, home } = getState();
  const homeName = home?.name || 'הבית שלי';

  sidebar.innerHTML = `
    <div class="sidebar-brand">
      <div class="sidebar-brand-icon">
        <i data-lucide="home"></i>
      </div>
      <div class="sidebar-brand-text">
        <h2>HomeFlow</h2>
        <span>${homeName}</span>
      </div>
    </div>
    <nav class="sidebar-nav">
      ${NAV_ITEMS.map((item) => {
        const isActive = currentRoute === item.hash || currentRoute.startsWith(item.hash + '/');
        return `
          <a href="${item.hash}" class="nav-item ${isActive ? 'active' : ''}" data-nav>
            <i data-lucide="${item.icon}"></i>
            <span>${item.label}</span>
          </a>
        `;
      }).join('')}
    </nav>
  `;

  if (mobileNav) {
    const quickItems = NAV_ITEMS.slice(0, 5);
    mobileNav.innerHTML = quickItems
      .map((item) => {
        const isActive = currentRoute === item.hash || currentRoute.startsWith(item.hash + '/');
        return `
          <a href="${item.hash}" class="mobile-nav-item ${isActive ? 'active' : ''}">
            <i data-lucide="${item.icon}"></i>
            <span>${item.label}</span>
          </a>
        `;
      })
      .join('');
  }

  sidebar.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      sidebar.classList.remove('open');
    });
  });

  if (typeof window.lucide !== 'undefined') {
    window.lucide.createIcons();
  }
}
