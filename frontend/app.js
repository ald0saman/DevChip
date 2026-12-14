'use strict';

const TAB_NAMES = ['forge', 'gallery', 'stats'];
let lastFocusedElement = null;
const forgeState = {
  validatedProfile: null
};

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

function buildFallbackAvatarDataUri(label) {
  const initial = escapeHtml((label || 'D').trim().charAt(0).toUpperCase() || 'D');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#FF4D00"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="monospace" font-size="28" font-weight="700" fill="#141413">${initial}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function showForgeError(message) {
  const banner = document.getElementById('forge-error-banner');
  if (!banner) {
    return;
  }
  banner.textContent = `[ERROR] ${message}`;
  banner.hidden = false;
}

function clearForgeError() {
  const banner = document.getElementById('forge-error-banner');
  if (!banner) {
    return;
  }
  banner.textContent = '';
  banner.hidden = true;
}

function renderValidatedProfilePreview({ displayName, primaryStack, source, profile }) {
  const badgeEl = document.getElementById('forge-preview-badge');
  const metaEl = document.getElementById('forge-preview-meta');
  const container = document.getElementById('forge-preview-content');
  if (!container) {
    return;
  }

  if (badgeEl) {
    badgeEl.textContent = 'VERIFIED';
  }
  if (metaEl) {
    metaEl.textContent = source === 'cache' ? 'SOURCE: CACHE' : 'SOURCE: GITHUB';
  }

  const fallbackAvatar = buildFallbackAvatarDataUri(displayName || profile.username);
  const avatarSrc = profile.avatar ? escapeHtml(profile.avatar) : fallbackAvatar;

  container.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center gap-4 p-3 border-2 border-neutral-900 bg-neutral-100 rounded-sm">
        <img
          src="${avatarSrc}"
          alt="Avatar GitHub ${escapeHtml(profile.username)}"
          width="64"
          height="64"
          class="avatar-frame"
          onerror="this.onerror=null;this.src='${fallbackAvatar}';"
        />
        <div class="min-w-0">
          <p class="font-heading text-lg font-bold truncate">${escapeHtml(displayName)}</p>
          <p class="font-mono text-xs text-neutral-600 truncate">@${escapeHtml(profile.username)}</p>
          <p class="font-mono text-xs font-semibold mt-1">
            ${escapeHtml(primaryStack)} | ${Number(profile.repos) || 0} REPO PUBLIK
          </p>
        </div>
      </div>
      <div class="success-banner">
        Profil GitHub tervalidasi. Siap lanjut ke kuis 6 pertanyaan (hadir di issue berikutnya).
      </div>
    </div>
  `;
}

async function handleForgeProfileSubmit(event) {
  event.preventDefault();
  clearForgeError();

  const nameInput = document.getElementById('forge-display-name');
  const usernameInput = document.getElementById('forge-github-username');
  const stackInput = document.getElementById('forge-stack');
  const submitBtn = document.getElementById('forge-validate-btn');

  if (!nameInput || !usernameInput || !stackInput || !submitBtn) {
    return;
  }

  const displayName = nameInput.value.trim();
  const rawUsername = usernameInput.value.trim().replace(/^@+/, '');
  const primaryStack = stackInput.value.trim();

  if (!displayName) {
    showForgeError('Nama tampilan wajib diisi.');
    nameInput.focus();
    return;
  }
  if (!rawUsername) {
    showForgeError('Username GitHub wajib diisi.');
    usernameInput.focus();
    return;
  }
  if (!primaryStack) {
    showForgeError('Tech stack utama wajib diisi.');
    stackInput.focus();
    return;
  }

  submitBtn.disabled = true;
  const originalHtml = submitBtn.innerHTML;
  submitBtn.textContent = 'MEMVALIDASI GITHUB...';

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`/api/github/${encodeURIComponent(rawUsername)}`, {
      method: 'GET',
      signal: controller.signal
    });
    const data = await response.json();

    if (!response.ok || !data || !data.profile) {
      showForgeError((data && data.error) || 'Gagal memvalidasi username GitHub.');
      usernameInput.focus();
      return;
    }

    forgeState.validatedProfile = {
      displayName,
      primaryStack,
      source: data.source,
      profile: data.profile
    };

    renderValidatedProfilePreview(forgeState.validatedProfile);
    showToast(`Profil @${data.profile.username} tervalidasi!`, 'success');
  } catch (_err) {
    showForgeError('Koneksi ke GitHub lambat atau server offline. Coba lagi.');
    usernameInput.focus();
  } finally {
    window.clearTimeout(timeoutId);
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalHtml;
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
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

  const forgeForm = document.getElementById('forge-profile-form');
  if (forgeForm) {
    forgeForm.addEventListener('submit', handleForgeProfileSubmit);
  }

  const stackInput = document.getElementById('forge-stack');
  const presetChips = document.querySelectorAll('.preset-chip[data-stack]');
  for (const chip of presetChips) {
    chip.addEventListener('click', () => {
      if (stackInput) {
        stackInput.value = chip.dataset.stack;
      }
      for (const other of presetChips) {
        other.classList.toggle('is-active', other === chip);
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
  checkDatabaseHealth();
});

window.DevChipUI = {
  state: forgeState,
  escapeHtml,
  showToast,
  switchTab,
  openModal,
  closeModal,
  checkDatabaseHealth
};
