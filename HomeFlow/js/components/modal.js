import { escapeHtml } from '../utils/helpers.js';

let currentOnClose = null;

export function openModal({ title, content, footer = '', onClose = null }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  currentOnClose = onClose;

  root.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-header">
          <h3 id="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn-icon" id="modal-close-btn" aria-label="סגור">
            <i data-lucide="x"></i>
          </button>
        </div>
        <div class="modal-body" id="modal-body-content">
          ${content}
        </div>
        ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
      </div>
    </div>
  `;

  if (typeof window.lucide !== 'undefined') {
    window.lucide.createIcons();
  }

  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (typeof currentOnClose === 'function') {
    const cb = currentOnClose;
    currentOnClose = null;
    cb();
  }
}

export function confirmDialog({ title = 'אישור פעולה', message, confirmText = 'אישור', danger = true }) {
  return new Promise((resolve) => {
    openModal({
      title,
      content: `<p>${escapeHtml(message)}</p>`,
      footer: `
        <button type="button" class="btn btn-secondary" id="confirm-cancel">ביטול</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok">${escapeHtml(confirmText)}</button>
      `,
      onClose: () => resolve(false)
    });

    document.getElementById('confirm-cancel')?.addEventListener('click', () => {
      currentOnClose = null;
      closeModal();
      resolve(false);
    });
    document.getElementById('confirm-ok')?.addEventListener('click', () => {
      currentOnClose = null;
      closeModal();
      resolve(true);
    });
  });
}
