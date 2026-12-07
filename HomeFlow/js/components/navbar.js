import { getState, toggleTheme } from '../state.js';
import { debounce } from '../utils/helpers.js';
import { globalSearch } from '../services/searchService.js';
import { openModal } from './modal.js';
import { escapeHtml } from '../utils/helpers.js';

export function renderNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const { theme } = getState();

  navbar.innerHTML = `
    <div style="display:flex;align-items:center;gap:0.75rem;flex:1;">
      <button type="button" class="btn-icon mobile-menu-btn" id="mobile-menu-toggle" aria-label="פתח תפריט">
        <i data-lucide="menu"></i>
      </button>
      <div class="navbar-search">
        <i data-lucide="search" class="navbar-search-icon" style="width:18px;height:18px;"></i>
        <input type="search" id="global-search-input" placeholder="חיפוש גלובלי: חדרים, משימות, פרויקטים, קניות..." aria-label="חיפוש גלובלי">
      </div>
    </div>
    <div class="navbar-actions">
      <button type="button" class="btn-icon" id="theme-toggle-btn" title="החלף ערכת נושא" aria-label="החלף ערכת נושא">
        <i data-lucide="${theme === 'dark' ? 'sun' : 'moon'}"></i>
      </button>
    </div>
  `;

  document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.toggle('open');
  });

  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    toggleTheme();
    renderNavbar();
  });

  const searchInput = document.getElementById('global-search-input');
  if (searchInput) {
    searchInput.addEventListener(
      'input',
      debounce(async (e) => {
        const q = e.target.value.trim();
        if (q.length < 2) return;
        const results = await globalSearch(q);
        showSearchResultsModal(q, results);
      }, 450)
    );
  }

  if (typeof window.lucide !== 'undefined') {
    window.lucide.createIcons();
  }
}

function showSearchResultsModal(query, groups) {
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const content =
    total === 0
      ? `<p class="text-muted">לא נמצאו תוצאות עבור "${escapeHtml(query)}".</p>`
      : groups
          .filter((g) => g.items.length > 0)
          .map(
            (g) => `
          <div style="margin-bottom:1rem;">
            <h4 style="margin-bottom:0.5rem;color:var(--text-muted);">${escapeHtml(g.label)} (${g.items.length})</h4>
            <div style="display:flex;flex-direction:column;gap:0.4rem;">
              ${g.items
                .slice(0, 5)
                .map(
                  (item) => `
                <a href="${item.hash}" class="card" style="padding:0.6rem 0.9rem;display:flex;justify-content:space-between;align-items:center;" onclick="document.getElementById('modal-root').innerHTML=''">
                  <span>${escapeHtml(item.title)}</span>
                  <span class="badge">${escapeHtml(item.sub || '')}</span>
                </a>
              `
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('');

  openModal({
    title: `תוצאות חיפוש: "${query}"`,
    content
  });
}
