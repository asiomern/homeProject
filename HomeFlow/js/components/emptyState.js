import { escapeHtml } from '../utils/helpers.js';

export function renderEmptyState({ icon = 'inbox', title, description = '', actionHtml = '' }) {
  return `
    <div class="empty-state">
      <div style="width:52px;height:52px;border-radius:50%;background:var(--bg-subtle);display:flex;align-items:center;justify-content:center;color:var(--color-primary);">
        <i data-lucide="${icon}"></i>
      </div>
      <h3>${escapeHtml(title)}</h3>
      ${description ? `<p class="text-muted" style="max-width:400px;">${escapeHtml(description)}</p>` : ''}
      ${actionHtml}
    </div>
  `;
}
