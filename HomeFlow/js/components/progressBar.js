export function renderProgressBar(percent, label = '') {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
  let colorClass = '';
  if (clamped >= 100) colorClass = 'danger';
  else if (clamped >= 80) colorClass = 'warning';

  return `
    <div style="width:100%;">
      ${label ? `<div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px;"><span>${label}</span><span>${clamped}%</span></div>` : ''}
      <div class="progress-bar" role="progressbar" aria-valuenow="${clamped}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill ${colorClass}" style="width:${clamped}%"></div>
      </div>
    </div>
  `;
}
