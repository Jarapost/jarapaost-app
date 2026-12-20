/* Shared UI helpers: escaping, contrast, toasts, bottom sheets & modals */
window.AppUI = (function () {
  const overlayHost = () => document.getElementById('overlay-host');
  const toastRegion = () => document.getElementById('toast-region');
  let activeCleanup = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getContrastText(hex) {
    const clean = (hex || '#2563EB').replace('#', '');
    if (clean.length !== 6) return '#FFFFFF';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? '#0F172A' : '#FFFFFF';
  }

  function toast(message, duration = 2300) {
    const region = toastRegion();
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      setTimeout(() => el.remove(), 220);
    }, duration);
  }

  function closeSheet() {
    const host = overlayHost();
    if (!host) return;
    host.hidden = true;
    host.classList.remove('is-center');
    host.innerHTML = '';
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function openSheet({ title, bodyHtml, center = false, onMount, onClose, dismissible = true }) {
    const host = overlayHost();
    if (!host) return;
    closeSheet();

    host.classList.toggle('is-center', Boolean(center));
    host.innerHTML = `
      <div class="sheet-panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        ${center ? '' : '<div class="sheet-handle" aria-hidden="true"></div>'}
        <div class="sheet-header">
          <h2 class="sheet-title">${esc(title)}</h2>
          ${dismissible ? `<button type="button" class="mini-icon-btn" data-close-sheet aria-label="Cerrar">${window.AppIcons.get('x')}</button>` : ''}
        </div>
        <div class="sheet-body">${bodyHtml}</div>
      </div>
    `;
    host.hidden = false;

    const handleKey = (e) => {
      if (e.key === 'Escape' && dismissible) closeSheet();
    };
    const handleBackdrop = (e) => {
      if (dismissible && e.target === host) closeSheet();
    };
    const closeBtns = host.querySelectorAll('[data-close-sheet]');
    closeBtns.forEach((btn) => btn.addEventListener('click', closeSheet));

    host.addEventListener('click', handleBackdrop);
    document.addEventListener('keydown', handleKey);

    activeCleanup = () => {
      host.removeEventListener('click', handleBackdrop);
      document.removeEventListener('keydown', handleKey);
      if (typeof onClose === 'function') onClose();
    };

    if (typeof onMount === 'function') {
      onMount(host.querySelector('.sheet-panel'));
    }
  }

  function openConfirm({ title, message, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, onConfirm, extraAction }) {
    openSheet({
      title,
      center: true,
      bodyHtml: `
        <p class="confirm-copy">${esc(message)}</p>
        <div class="sheet-actions ${extraAction ? 'is-stack' : ''}">
          ${extraAction ? `<button type="button" class="btn btn-surface btn-block" id="modal-extra">${esc(extraAction.label)}</button>` : ''}
          <button type="button" class="btn ${danger ? 'btn-wrong' : 'btn-primary'} btn-block" id="modal-confirm">${esc(confirmLabel)}</button>
          <button type="button" class="btn btn-surface btn-block" id="modal-cancel">${esc(cancelLabel)}</button>
        </div>
      `,
      onMount: (panel) => {
        panel.querySelector('#modal-cancel').addEventListener('click', closeSheet);
        panel.querySelector('#modal-confirm').addEventListener('click', () => {
          closeSheet();
          if (typeof onConfirm === 'function') onConfirm();
        });
        if (extraAction) {
          panel.querySelector('#modal-extra').addEventListener('click', () => {
            closeSheet();
            if (typeof extraAction.onClick === 'function') extraAction.onClick();
          });
        }
      }
    });
  }

  function openThemePicker() {
    const current = window.AppState.getTheme().id;
    const gridHtml = window.AppState.THEMES.map((t) => {
      const active = t.id === current ? 'is-active' : '';
      return `
        <button type="button" class="theme-option ${active}" data-theme-id="${t.id}">
          <span class="theme-preview-dots" style="background:${t.bg}">
            <span class="theme-preview-accent" style="background:${t.accent}"></span>
          </span>
          <span>
            <span class="theme-option-name" style="display:block">${esc(t.name)}</span>
            <span class="theme-option-sub">${esc(t.sub)}</span>
          </span>
        </button>
      `;
    }).join('');

    openSheet({
      title: 'Tema de color',
      bodyHtml: `
        <p class="confirm-copy" style="margin-bottom:12px">Cambia al instante el estilo de la app. Todos los temas mantienen alto contraste.</p>
        <div class="theme-grid">${gridHtml}</div>
      `,
      onMount: (panel) => {
        panel.querySelectorAll('[data-theme-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const chosen = window.AppState.applyTheme(btn.getAttribute('data-theme-id'));
            panel.querySelectorAll('.theme-option').forEach((el) => {
              el.classList.toggle('is-active', el.getAttribute('data-theme-id') === chosen.id);
            });
            toast(`Tema: ${chosen.name}`, 1400);
          });
        });
      }
    });
  }

  function renderColorSwatches(selectedColor) {
    return window.AppState.FOLDER_COLORS.map((color) => {
      const isSelected = color.toLowerCase() === (selectedColor || '').toLowerCase();
      return `
        <button
          type="button"
          class="color-swatch ${isSelected ? 'is-selected' : ''}"
          style="background:${color}; color:${getContrastText(color)}"
          data-color="${color}"
          aria-label="Color ${color}"
        >${isSelected ? window.AppIcons.get('check') : ''}</button>
      `;
    }).join('');
  }

  function bindColorSwatches(container, initialColor, onChange) {
    let current = initialColor || window.AppState.FOLDER_COLORS[0];
    container.querySelectorAll('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        current = btn.getAttribute('data-color');
        container.querySelectorAll('[data-color]').forEach((other) => {
          const active = other === btn;
          other.classList.toggle('is-selected', active);
          other.innerHTML = active ? window.AppIcons.get('check') : '';
        });
        if (typeof onChange === 'function') onChange(current);
      });
    });
    return () => current;
  }

  function formatDateShort(iso) {
    const d = new Date(iso);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const isYesterday = d.toDateString() === yest.toDateString();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (isToday) return `Hoy, ${hh}:${mm}`;
    if (isYesterday) return `Ayer, ${hh}:${mm}`;
    return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) + `, ${hh}:${mm}`;
  }

  return {
    esc,
    getContrastText,
    toast,
    openSheet,
    closeSheet,
    openConfirm,
    openThemePicker,
    renderColorSwatches,
    bindColorSwatches,
    formatDateShort
  };
})();

