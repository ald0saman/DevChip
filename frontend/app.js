'use strict';

const TAB_NAMES = ['forge', 'gallery', 'stats'];
let lastFocusedElement = null;

/**
 * Escape HTML special characters before inserting dynamic text into the DOM.
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Show a temporary toast notification that auto-dismisses after 2.5 seconds.
 */
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) {
    return;
  }

  const toast = document.createElement('div');
  const typeClass = type === 'success' || type === 'error' ? `toast-${type}` : '';
  toast.className = `toast ${typeClass}`.trim();
  toast.textContent = String(message);
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 2500);
}

function switchTab(targetTab) {
  if (!TAB_NAMES.includes(targetTab)) {
    return;
  }

  for (const name of TAB_NAMES) {
    const button = document.getElementById(`tab-btn-${name}`);
    const panel = document.getElementById(`tab-${name}`);
    const isActive = name === targetTab;

    if (button) {
      button.setAttribute('aria-selected', isActive ? 'true' : 'false');
    }
    if (panel) {
      panel.hidden = !isActive;
    }
  }
}

function openModal(title, bodyHtml) {
  const modal = document.getElementById('chip-modal');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const closeBtn = document.getElementById('modal-close-btn');

  if (!modal || !titleEl || !bodyEl) {
    return;
  }

  lastFocusedElement = document.activeElement;
  titleEl.textContent = String(title);
  bodyEl.innerHTML = bodyHtml;
  modal.hidden = false;

  if (closeBtn) {
    closeBtn.focus();
  }
}

function closeModal() {
  const modal = document.getElementById('chip-modal');
  if (!modal || modal.hidden) {
    return;
  }

  modal.hidden = true;
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

async function checkDatabaseHealth() {
  const pill = document.getElementById('db-status-pill');
  const textEl = document.getElementById('db-status-text');
  if (!pill || !textEl) {
    return;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch('/api/health', {
      method: 'GET',
      signal: controller.signal
    });
    const data = await response.json();

    if (response.ok && data && data.database === 'connected') {
      pill.classList.remove('is-offline');
      pill.classList.add('is-online');
      textEl.textContent = 'DB: ONLINE';
      return;
    }

    pill.classList.remove('is-online');
    pill.classList.add('is-offline');
    textEl.textContent = 'DB: OFFLINE';
  } catch (_err) {
    pill.classList.remove('is-online');
    pill.classList.add('is-offline');
    textEl.textContent = 'DB: OFFLINE';
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function bindEvents() {
  const tabButtons = document.querySelectorAll('[role="tab"][data-tab]');
  for (const btn of tabButtons) {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  }

  const brandLink = document.querySelector('[data-tab-link="forge"]');
  if (brandLink) {
    brandLink.addEventListener('click', (event) => {
      event.preventDefault();
      switchTab('forge');
    });
  }

  const modal = document.getElementById('chip-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }
  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModal();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
  checkDatabaseHealth();
});

window.DevChipUI = {
  escapeHtml,
  showToast,
  switchTab,
  openModal,
  closeModal,
  checkDatabaseHealth
};
