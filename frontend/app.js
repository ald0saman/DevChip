'use strict';

const TAB_NAMES = ['forge', 'gallery', 'stats'];
let lastFocusedElement = null;
let gallerySearchTimer = null;
const forgeState = {
  validatedProfile: null,
  questions: [],
  answers: new Map(),
  currentIndex: 0,
  printedCard: null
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

  if (targetTab === 'gallery') {
    loadGalleryChips();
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

function renderRadarSvg(stats) {
  const axes = [
    { key: 'vibe', label: 'VIBE' },
    { key: 'debug', label: 'DEBUG' },
    { key: 'speed', label: 'SPEED' },
    { key: 'architecture', label: 'ARCH' },
    { key: 'caffeine', label: 'CAFF' }
  ];
  const cx = 120;
  const cy = 105;
  const maxR = 68;
  const labelR = 88;

  const getPoint = (index, ratio) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axes.length;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const rings = [0.33, 0.66, 1]
    .map((ratio) => {
      const pts = axes.map((_, i) => getPoint(i, ratio).map((n) => n.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#A8A69E" stroke-width="1" />`;
    })
    .join('');

  const spokes = axes
    .map((_, i) => {
      const [x, y] = getPoint(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#A8A69E" stroke-width="1" />`;
    })
    .join('');

  const dataCoords = axes.map((axis, i) => {
    const val = Math.max(0, Math.min(100, Number(stats && stats[axis.key]) || 45));
    return getPoint(i, val / 100);
  });
  const dataPoints = dataCoords.map((pt) => pt.map((n) => n.toFixed(1)).join(',')).join(' ');
  const dots = dataCoords
    .map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#141413" />`)
    .join('');

  const labels = axes
    .map((axis, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
      const x = cx + Math.cos(angle) * labelR;
      const y = cy + Math.sin(angle) * labelR;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#141413">${axis.label}</text>`;
    })
    .join('');

  return `
    <svg viewBox="0 0 240 210" class="w-full max-w-[240px] mx-auto block" role="img" aria-label="Radar chart 5 statistik developer">
      ${rings}
      ${spokes}
      <polygon points="${dataPoints}" fill="rgba(255, 77, 0, 0.22)" stroke="#FF4D00" stroke-width="2.5" />
      ${dots}
      ${labels}
    </svg>
  `;
}

function renderDevChipCard(card) {
  const rarity = ['Rare', 'Epic', 'Legendary', 'Mythic'].includes(card.rarity) ? card.rarity : 'Rare';
  const fallbackAvatar = buildFallbackAvatarDataUri(card.display_name || card.github_username);
  const avatarSrc = card.github_avatar ? escapeHtml(card.github_avatar) : fallbackAvatar;
  const stats = card.stats || {};
  const traits = Array.isArray(card.traits) ? card.traits.slice(0, 3) : [];

  const statRows = [
    ['VIBE', stats.vibe],
    ['DEBUG', stats.debug],
    ['SPEED', stats.speed],
    ['ARCH', stats.architecture],
    ['CAFF', stats.caffeine]
  ]
    .map(([label, rawVal]) => {
      const val = Math.max(45, Math.min(99, Number(rawVal) || 45));
      return `
        <div class="flex items-center gap-2 text-xs font-mono">
          <span class="w-12 font-bold">${label}</span>
          <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${val}%"></div></div>
          <span class="w-7 text-right font-bold">${val}</span>
        </div>
      `;
    })
    .join('');

  const traitBadges = traits
    .map((trait) => `<span class="pixel-badge">${escapeHtml(trait)}</span>`)
    .join('');

  const pinsHtml = '<span class="chip-pin"></span>'.repeat(6);

  return `
    <div class="devchip-shell" id="devchip-card-capture">
      <div class="chip-pins chip-pins-left" aria-hidden="true">${pinsHtml}</div>
      <article class="devchip-card">
        <div class="devchip-header rarity-${rarity}">
          <span>${escapeHtml(rarity.toUpperCase())}</span>
          <span>VIBE ${Number(card.vibe_score) || 45}</span>
        </div>
        <div class="p-4 space-y-3">
          <div class="flex items-center gap-3">
            <img
              src="${avatarSrc}"
              alt="Avatar ${escapeHtml(card.display_name)}"
              width="64"
              height="64"
              class="avatar-frame"
              onerror="this.onerror=null;this.src='${fallbackAvatar}';"
            />
            <div class="min-w-0">
              <h3 class="font-heading text-lg font-bold leading-tight truncate">${escapeHtml(card.display_name)}</h3>
              <p class="font-mono text-xs text-neutral-600 truncate">@${escapeHtml(card.github_username)} · ${Number(card.github_repos) || 0} repos</p>
              <p class="font-mono text-xs font-bold mt-1 truncate">${escapeHtml(card.primary_stack)}</p>
            </div>
          </div>

          <div class="archetype-box">
            <p class="font-pixel text-xs font-bold">${escapeHtml(card.archetype_title)}</p>
            <p class="text-xs text-neutral-600 mt-1">${escapeHtml(card.archetype_tagline)}</p>
          </div>

          <div>${renderRadarSvg(stats)}</div>

          <div class="space-y-1.5">${statRows}</div>

          <div class="flex flex-wrap gap-1.5 pt-1">${traitBadges}</div>

          <div class="pt-2 border-t-2 border-neutral-900 flex items-center justify-between text-xs font-mono text-neutral-600">
            <span>CHIP #${escapeHtml(card.slug)}</span>
            <span>▲ ${Number(card.upvotes) || 0}</span>
          </div>
        </div>
      </article>
      <div class="chip-pins chip-pins-right" aria-hidden="true">${pinsHtml}</div>
    </div>
  `;
}

function showForgePanel(stepName) {
  const panels = {
    profile: document.getElementById('forge-step-profile'),
    quiz: document.getElementById('forge-step-quiz'),
    done: document.getElementById('forge-step-done')
  };
  for (const [key, el] of Object.entries(panels)) {
    if (el) {
      el.hidden = key !== stepName;
    }
  }
}

function renderQuizQuestion() {
  const questions = forgeState.questions;
  const idx = forgeState.currentIndex;
  const q = questions[idx];
  if (!q) {
    return;
  }

  const counterEl = document.getElementById('quiz-counter');
  const fillEl = document.getElementById('quiz-progress-fill');
  const catEl = document.getElementById('quiz-category-badge');
  const textEl = document.getElementById('quiz-question-text');
  const listEl = document.getElementById('quiz-options-list');
  const nextBtn = document.getElementById('quiz-next-btn');
  const errEl = document.getElementById('quiz-error-banner');

  if (errEl) {
    errEl.hidden = true;
    errEl.textContent = '';
  }
  if (counterEl) {
    counterEl.textContent = `${idx + 1} / ${questions.length}`;
  }
  if (fillEl) {
    fillEl.style.width = `${((idx + 1) / questions.length) * 100}%`;
  }
  if (catEl) {
    catEl.textContent = q.category.toUpperCase();
  }
  if (textEl) {
    textEl.textContent = q.question;
  }

  const selectedOptId = forgeState.answers.get(q.id) || '';

  if (listEl) {
    listEl.innerHTML = '';
    for (const opt of q.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `quiz-option ${selectedOptId === opt.id ? 'is-selected' : ''}`.trim();
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', selectedOptId === opt.id ? 'true' : 'false');
      btn.innerHTML = `
        <span class="quiz-option-key">${escapeHtml(opt.id.toUpperCase())}</span>
        <span class="text-sm leading-snug">${escapeHtml(opt.text)}</span>
      `;
      btn.addEventListener('click', () => {
        forgeState.answers.set(q.id, opt.id);
        renderQuizQuestion();
      });
      listEl.appendChild(btn);
    }
  }

  if (nextBtn) {
    nextBtn.disabled = !selectedOptId;
    nextBtn.textContent = idx === questions.length - 1 ? 'Cetak DevChip' : 'Lanjut';
  }
}

async function startQuizStep() {
  const response = await fetch('/api/quiz', { method: 'GET' });
  const data = await response.json();
  if (!response.ok || !data || !Array.isArray(data.questions) || data.questions.length !== 6) {
    throw new Error((data && data.error) || 'Gagal memuat 6 pertanyaan kuis.');
  }

  forgeState.questions = data.questions;
  forgeState.answers = new Map();
  forgeState.currentIndex = 0;
  showForgePanel('quiz');
  renderQuizQuestion();
}

async function submitQuizAnswers() {
  const nextBtn = document.getElementById('quiz-next-btn');
  const errEl = document.getElementById('quiz-error-banner');
  const previewContent = document.getElementById('forge-preview-content');
  const badgeEl = document.getElementById('forge-preview-badge');
  const metaEl = document.getElementById('forge-preview-meta');
  const successBanner = document.getElementById('forge-success-banner');

  if (!forgeState.validatedProfile || !nextBtn) {
    return;
  }

  const answers = forgeState.questions.map((q) => ({
    questionId: q.id,
    optionId: forgeState.answers.get(q.id)
  }));

  nextBtn.disabled = true;
  nextBtn.textContent = 'MENCETAK CHIP...';
  if (errEl) {
    errEl.hidden = true;
  }

  try {
    const response = await fetch('/api/chips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: forgeState.validatedProfile.displayName,
        githubUsername: forgeState.validatedProfile.profile.username,
        primaryStack: forgeState.validatedProfile.primaryStack,
        answers
      })
    });
    const data = await response.json();

    if (!response.ok || !data || !data.card) {
      if (errEl) {
        errEl.textContent = `[ERROR] ${(data && data.error) || 'Gagal mencetak kartu DevChip.'}`;
        errEl.hidden = false;
      }
      nextBtn.disabled = false;
      nextBtn.textContent = 'Cetak DevChip';
      return;
    }

    forgeState.printedCard = data.card;
    window.history.replaceState(null, '', `/?chip=${encodeURIComponent(data.card.slug)}`);

    if (badgeEl) {
      badgeEl.textContent = data.card.rarity.toUpperCase();
    }
    if (metaEl) {
      metaEl.textContent = `CHIP #${data.card.slug}`;
    }
    if (previewContent) {
      previewContent.innerHTML = renderDevChipCard(data.card);
    }
    if (successBanner) {
      successBanner.textContent = `DevChip #${data.card.slug} berhasil dicetak dan disimpan ke PostgreSQL.`;
    }

    showForgePanel('done');
    showToast(`DevChip #${data.card.slug} berhasil dicetak!`, 'success');
  } catch (_err) {
    if (errEl) {
      errEl.textContent = '[ERROR] Koneksi ke server gagal saat mencetak kartu.';
      errEl.hidden = false;
    }
    nextBtn.disabled = false;
    nextBtn.textContent = 'Cetak DevChip';
  }
}

function resetForgeFlow() {
  forgeState.validatedProfile = null;
  forgeState.questions = [];
  forgeState.answers = new Map();
  forgeState.currentIndex = 0;
  forgeState.printedCard = null;
  window.history.replaceState(null, '', '/');

  const form = document.getElementById('forge-profile-form');
  if (form) {
    form.reset();
  }
  const badgeEl = document.getElementById('forge-preview-badge');
  const metaEl = document.getElementById('forge-preview-meta');
  const previewContent = document.getElementById('forge-preview-content');
  if (badgeEl) {
    badgeEl.textContent = 'PREVIEW';
  }
  if (metaEl) {
    metaEl.textContent = 'SAMPLE CHIP';
  }
  if (previewContent) {
    previewContent.innerHTML = `
      <div class="empty-box">
        <p class="font-mono text-sm text-neutral-900 font-semibold">
          Kartu microchip dan Radar Chart tampil di sini setelah profil tervalidasi.
        </p>
      </div>
    `;
  }
  showForgePanel('profile');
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
    await startQuizStep();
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

async function loadGalleryChips() {
  const grid = document.getElementById('gallery-grid');
  const statusEl = document.getElementById('gallery-status');
  const emptyEl = document.getElementById('gallery-empty');
  const searchInput = document.getElementById('gallery-search');
  const raritySelect = document.getElementById('gallery-rarity');

  if (!grid || !statusEl || !emptyEl) {
    return;
  }

  const q = searchInput ? searchInput.value.trim() : '';
  const rarity = raritySelect ? raritySelect.value : 'ALL';

  statusEl.textContent = 'MEMUAT DATA GALERI...';
  statusEl.hidden = false;
  emptyEl.hidden = true;
  grid.innerHTML = '';

  try {
    const params = new URLSearchParams({ rarity, q });
    const response = await fetch(`/api/chips?${params.toString()}`, { method: 'GET' });
    const data = await response.json();

    if (!response.ok || !data || !Array.isArray(data.chips)) {
      throw new Error('Failed to load gallery');
    }

    statusEl.hidden = true;

    if (data.chips.length === 0) {
      emptyEl.hidden = false;
      return;
    }

    grid.innerHTML = '';
    for (const card of data.chips) {
      const rarityKey = ['Rare', 'Epic', 'Legendary', 'Mythic'].includes(card.rarity) ? card.rarity : 'Rare';
      const article = document.createElement('article');
      article.className = 'mini-card';
      article.innerHTML = `
        <div>
          <div class="devchip-header rarity-${rarityKey}">
            <span>${escapeHtml(rarityKey.toUpperCase())}</span>
            <span>VIBE ${Number(card.vibe_score) || 45}</span>
          </div>
          <div class="p-4 space-y-2">
            <div>
              <h3 class="font-heading text-lg font-bold truncate">${escapeHtml(card.display_name)}</h3>
              <p class="font-mono text-xs text-neutral-600 truncate">@${escapeHtml(card.github_username)}</p>
            </div>
            <p class="font-mono text-xs font-bold truncate">${escapeHtml(card.primary_stack)}</p>
            <p class="text-xs font-semibold text-neutral-600 truncate">${escapeHtml(card.archetype_title)}</p>
          </div>
        </div>
        <div class="px-4 pb-4 pt-2 border-t-2 border-neutral-900 flex items-center justify-between gap-2 bg-neutral-100">
          <button type="button" class="btn btn-secondary btn-sm gallery-preview-btn">
            Preview
          </button>
          <button type="button" class="btn btn-primary btn-sm gallery-upvote-btn">
            ▲ Upvote (<span class="upvote-count">${Number(card.upvotes) || 0}</span>)
          </button>
        </div>
      `;

      const previewBtn = article.querySelector('.gallery-preview-btn');
      if (previewBtn) {
        previewBtn.addEventListener('click', () => openChipPreviewModal(card.slug));
      }

      const upvoteBtn = article.querySelector('.gallery-upvote-btn');
      if (upvoteBtn) {
        upvoteBtn.addEventListener('click', () => handleUpvoteChip(card.slug, upvoteBtn));
      }

      grid.appendChild(article);
    }
  } catch (_err) {
    grid.innerHTML = '';
    emptyEl.hidden = true;
    statusEl.innerHTML = '';
    const errText = document.createElement('span');
    errText.textContent = 'Gagal mengambil data dari server. Klik Muat Ulang. ';
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn btn-secondary btn-sm ml-2';
    retryBtn.textContent = 'Muat Ulang';
    retryBtn.addEventListener('click', loadGalleryChips);
    statusEl.appendChild(errText);
    statusEl.appendChild(retryBtn);
    statusEl.hidden = false;
  }
}

async function openChipPreviewModal(slug) {
  try {
    const response = await fetch(`/api/chips/${encodeURIComponent(slug)}`, { method: 'GET' });
    const data = await response.json();
    if (!response.ok || !data || !data.card) {
      showToast('Gagal memuat detail kartu DevChip.', 'error');
      return;
    }
    openModal(`DEVCHIP #${data.card.slug}`, renderDevChipCard(data.card));
  } catch (_err) {
    showToast('Koneksi gagal saat membuka pratinjau kartu.', 'error');
  }
}

async function handleUpvoteChip(slug, buttonEl) {
  if (!buttonEl || buttonEl.disabled) {
    return;
  }
  const countEl = buttonEl.querySelector('.upvote-count');
  buttonEl.disabled = true;

  try {
    const response = await fetch(`/api/chips/${encodeURIComponent(slug)}/upvote`, {
      method: 'POST'
    });
    const data = await response.json();
    if (!response.ok || !data || !data.card) {
      showToast('Gagal mencatat upvote.', 'error');
      return;
    }
    if (countEl) {
      countEl.textContent = String(Number(data.card.upvotes) || 0);
    }
    showToast('Upvote tercatat!', 'success');
  } catch (_err) {
    showToast('Koneksi gagal saat mencatat upvote.', 'error');
  } finally {
    buttonEl.disabled = false;
  }
}

function resetGalleryFilters() {
  const searchInput = document.getElementById('gallery-search');
  const raritySelect = document.getElementById('gallery-rarity');
  if (searchInput) {
    searchInput.value = '';
  }
  if (raritySelect) {
    raritySelect.value = 'ALL';
  }
  loadGalleryChips();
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

  const backBtn = document.getElementById('quiz-back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (forgeState.currentIndex > 0) {
        forgeState.currentIndex -= 1;
        renderQuizQuestion();
      } else {
        showForgePanel('profile');
      }
    });
  }

  const nextBtn = document.getElementById('quiz-next-btn');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (forgeState.currentIndex < forgeState.questions.length - 1) {
        forgeState.currentIndex += 1;
        renderQuizQuestion();
      } else {
        submitQuizAnswers();
      }
    });
  }

  const resetBtn = document.getElementById('forge-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', resetForgeFlow);
  }

  const gallerySearch = document.getElementById('gallery-search');
  if (gallerySearch) {
    gallerySearch.addEventListener('input', () => {
      window.clearTimeout(gallerySearchTimer);
      gallerySearchTimer = window.setTimeout(loadGalleryChips, 250);
    });
  }

  const galleryRarity = document.getElementById('gallery-rarity');
  if (galleryRarity) {
    galleryRarity.addEventListener('change', loadGalleryChips);
  }

  const galleryResetBtn = document.getElementById('gallery-reset-btn');
  if (galleryResetBtn) {
    galleryResetBtn.addEventListener('click', resetGalleryFilters);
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
  checkDatabaseHealth,
  renderRadarSvg,
  renderDevChipCard,
  loadGalleryChips
};
