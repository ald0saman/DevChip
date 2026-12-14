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
  } else if (targetTab === 'stats') {
    loadGlobalStats();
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

async function copyCardLink(slug) {
  const shareUrl = `${window.location.origin}/?chip=${encodeURIComponent(slug)}`;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(shareUrl);
    } else {
      const tempInput = document.createElement('input');
      tempInput.value = shareUrl;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      tempInput.remove();
    }
    showToast('Link kartu disalin!', 'success');
  } catch (_err) {
    showToast('Gagal menyalin link kartu.', 'error');
  }
}

function loadImageWithCors(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 3000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }
  if (line) {
    lines.push(line);
  }
  return lines.slice(0, 3);
}

async function exportCardToPng(card) {
  if (!card || !card.slug) {
    return;
  }

  const canvas = document.createElement('canvas');
  const width = 760;
  const height = 980;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    showToast('Browser tidak mendukung export PNG.', 'error');
    return;
  }

  const rarityPalette = {
    Rare: { bg: '#1D4ED8', fg: '#FFFFFF' },
    Epic: { bg: '#008A56', fg: '#FFFFFF' },
    Legendary: { bg: '#D97706', fg: '#141413' },
    Mythic: { bg: '#FF4D00', fg: '#141413' }
  };
  const rarity = rarityPalette[card.rarity] ? card.rarity : 'Rare';
  const headerColors = rarityPalette[rarity];

  // Outer canvas background
  ctx.fillStyle = '#F4F3EE';
  ctx.fillRect(0, 0, width, height);

  const cardX = 56;
  const cardY = 36;
  const cardW = width - 112;
  const cardH = height - 72;

  // Hard offset shadow
  ctx.fillStyle = '#141413';
  ctx.fillRect(cardX + 10, cardY + 10, cardW, cardH);

  // Microchip pins (6 per side)
  for (let i = 0; i < 6; i += 1) {
    const pinY = cardY + 78 + i * 136;
    ctx.fillStyle = '#A8A69E';
    ctx.fillRect(cardX - 18, pinY, 18, 28);
    ctx.fillRect(cardX + cardW, pinY, 18, 28);
    ctx.strokeStyle = '#141413';
    ctx.lineWidth = 3;
    ctx.strokeRect(cardX - 18, pinY, 18, 28);
    ctx.strokeRect(cardX + cardW, pinY, 18, 28);
  }

  // Card body
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 4;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  // Header bar
  const headerH = 56;
  ctx.fillStyle = headerColors.bg;
  ctx.fillRect(cardX, cardY, cardW, headerH);
  ctx.strokeRect(cardX, cardY, cardW, headerH);

  ctx.fillStyle = headerColors.fg;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(rarity.toUpperCase(), cardX + 24, cardY + headerH / 2);
  const vibeText = `VIBE ${Number(card.vibe_score) || 45}`;
  const vibeMetrics = ctx.measureText(vibeText);
  ctx.fillText(vibeText, cardX + cardW - 24 - vibeMetrics.width, cardY + headerH / 2);

  // Identity row + Avatar
  const padX = cardX + 28;
  const identityY = cardY + headerH + 26;
  const avatarSize = 96;
  const avatarImg = await loadImageWithCors(card.github_avatar);

  if (avatarImg) {
    ctx.drawImage(avatarImg, padX, identityY, avatarSize, avatarSize);
  } else {
    ctx.fillStyle = '#FF4D00';
    ctx.fillRect(padX, identityY, avatarSize, avatarSize);
    ctx.fillStyle = '#141413';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      String(card.display_name || card.github_username || 'D').charAt(0).toUpperCase(),
      padX + avatarSize / 2,
      identityY + avatarSize / 2 + 2
    );
    ctx.textAlign = 'left';
  }
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 3;
  ctx.strokeRect(padX, identityY, avatarSize, avatarSize);

  const textX = padX + avatarSize + 20;
  ctx.fillStyle = '#141413';
  ctx.font = '700 28px "Space Grotesk", sans-serif';
  ctx.fillText(String(card.display_name || '').slice(0, 26), textX, identityY + 22);

  ctx.fillStyle = '#575650';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText(
    `@${String(card.github_username || '')} · ${Number(card.github_repos) || 0} repos`,
    textX,
    identityY + 52
  );

  ctx.fillStyle = '#141413';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(String(card.primary_stack || '').slice(0, 34), textX, identityY + 80);

  // Archetype box
  const archY = identityY + avatarSize + 22;
  const archW = cardW - 56;
  const archH = 104;
  ctx.fillStyle = '#E8E6DF';
  ctx.fillRect(padX, archY, archW, archH);
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 3;
  ctx.strokeRect(padX, archY, archW, archH);

  ctx.fillStyle = '#141413';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(String(card.archetype_title || '').toUpperCase(), padX + 16, archY + 26);

  ctx.fillStyle = '#575650';
  ctx.font = '400 16px "Space Grotesk", sans-serif';
  const taglineLines = wrapCanvasText(ctx, card.archetype_tagline, archW - 32);
  taglineLines.forEach((line, index) => {
    ctx.fillText(line, padX + 16, archY + 54 + index * 22);
  });

  // Radar Chart
  const radarCx = width / 2;
  const radarCy = archY + archH + 150;
  const maxR = 105;
  const stats = card.stats || {};
  const axes = [
    { key: 'vibe', label: 'VIBE' },
    { key: 'debug', label: 'DEBUG' },
    { key: 'speed', label: 'SPEED' },
    { key: 'architecture', label: 'ARCH' },
    { key: 'caffeine', label: 'CAFF' }
  ];

  const getRadarPoint = (index, ratio) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axes.length;
    return [radarCx + Math.cos(angle) * maxR * ratio, radarCy + Math.sin(angle) * maxR * ratio];
  };

  for (const ratio of [0.33, 0.66, 1]) {
    ctx.beginPath();
    axes.forEach((_, i) => {
      const [px, py] = getRadarPoint(i, ratio);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    });
    ctx.closePath();
    ctx.strokeStyle = '#A8A69E';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  axes.forEach((axis, i) => {
    const [px, py] = getRadarPoint(i, 1);
    ctx.beginPath();
    ctx.moveTo(radarCx, radarCy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = '#A8A69E';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
    const lx = radarCx + Math.cos(angle) * (maxR + 28);
    const ly = radarCy + Math.sin(angle) * (maxR + 24);
    ctx.fillStyle = '#141413';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(axis.label, lx, ly);
  });
  ctx.textAlign = 'left';

  ctx.beginPath();
  const dataPoints = axes.map((axis, i) => {
    const val = Math.max(0, Math.min(100, Number(stats[axis.key]) || 45));
    return getRadarPoint(i, val / 100);
  });
  dataPoints.forEach(([px, py], i) => {
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 77, 0, 0.22)';
  ctx.fill();
  ctx.strokeStyle = '#FF4D00';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  dataPoints.forEach(([px, py]) => {
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#141413';
    ctx.fill();
  });

  // 5 Stat bars
  const barsY = radarCy + maxR + 48;
  const barX = padX + 76;
  const barW = archW - 126;
  axes.forEach((axis, i) => {
    const rowY = barsY + i * 32;
    const val = Math.max(45, Math.min(99, Number(stats[axis.key]) || 45));
    ctx.fillStyle = '#141413';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText(axis.label, padX, rowY + 8);

    ctx.fillStyle = '#E8E6DF';
    ctx.fillRect(barX, rowY, barW, 14);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(barX, rowY, (barW * val) / 100, 14);
    ctx.strokeStyle = '#141413';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, rowY, barW, 14);

    ctx.fillStyle = '#141413';
    ctx.textAlign = 'right';
    ctx.fillText(String(val), padX + archW, rowY + 8);
    ctx.textAlign = 'left';
  });

  // Traits
  const traits = Array.isArray(card.traits) ? card.traits.slice(0, 3) : [];
  let traitX = padX;
  const traitY = barsY + 172;
  ctx.font = '700 14px "JetBrains Mono", monospace';
  for (const trait of traits) {
    const label = String(trait).slice(0, 20);
    const tw = ctx.measureText(label).width + 20;
    ctx.fillStyle = '#E8E6DF';
    ctx.fillRect(traitX, traitY, tw, 30);
    ctx.strokeStyle = '#141413';
    ctx.lineWidth = 2;
    ctx.strokeRect(traitX, traitY, tw, 30);
    ctx.fillStyle = '#141413';
    ctx.fillText(label, traitX + 10, traitY + 16);
    traitX += tw + 10;
  }

  // Footer
  const footerY = cardY + cardH - 46;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 12);
  ctx.lineTo(padX + archW, footerY - 12);
  ctx.strokeStyle = '#141413';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#575650';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText(`CHIP #${String(card.slug)}`, padX, footerY + 10);
  const upText = `▲ ${Number(card.upvotes) || 0}`;
  ctx.textAlign = 'right';
  ctx.fillText(upText, padX + archW, footerY + 10);
  ctx.textAlign = 'left';

  canvas.toBlob((blob) => {
    if (!blob) {
      showToast('Gagal membuat file PNG.', 'error');
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `devchip-${card.slug}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`devchip-${card.slug}.png diunduh!`, 'success');
  }, 'image/png');
}

async function loadGlobalStats() {
  const statusEl = document.getElementById('stats-status');
  const emptyEl = document.getElementById('stats-empty');
  const breakdownEl = document.getElementById('stats-breakdown');
  const totalCardsEl = document.getElementById('stat-total-cards');
  const totalUpvotesEl = document.getElementById('stat-total-upvotes');
  const totalViewsEl = document.getElementById('stat-total-views');
  const avgVibeEl = document.getElementById('stat-avg-vibe');
  const archetypesEl = document.getElementById('stats-archetypes');
  const raritiesEl = document.getElementById('stats-rarities');

  if (!statusEl || !totalCardsEl) {
    return;
  }

  statusEl.textContent = 'MEMUAT...';
  statusEl.hidden = false;
  if (emptyEl) {
    emptyEl.hidden = true;
  }
  totalCardsEl.textContent = '--';
  totalUpvotesEl.textContent = '--';
  totalViewsEl.textContent = '--';
  avgVibeEl.textContent = '--';

  try {
    const response = await fetch('/api/stats', { method: 'GET' });
    const data = await response.json();
    if (!response.ok || !data || !data.summary) {
      throw new Error('Failed to load stats');
    }

    const totalCards = Number(data.summary.total_cards) || 0;
    totalCardsEl.textContent = String(totalCards);
    totalUpvotesEl.textContent = String(Number(data.summary.total_upvotes) || 0);
    totalViewsEl.textContent = String(Number(data.summary.total_views) || 0);
    avgVibeEl.textContent = totalCards > 0 ? String(Number(data.summary.avg_vibe_score) || 0) : '--';
    statusEl.hidden = true;

    if (totalCards === 0) {
      if (emptyEl) {
        emptyEl.hidden = false;
      }
      if (breakdownEl) {
        breakdownEl.hidden = true;
      }
      return;
    }

    if (breakdownEl) {
      breakdownEl.hidden = false;
    }

    if (archetypesEl) {
      archetypesEl.innerHTML = '';
      for (const item of data.archetypes || []) {
        const pct = Math.round(((Number(item.count) || 0) / totalCards) * 100);
        const row = document.createElement('div');
        row.innerHTML = `
          <div class="flex justify-between text-xs font-mono font-semibold mb-1">
            <span>${escapeHtml(item.archetype_title || item.archetype_key)}</span>
            <span>${Number(item.count) || 0} (${pct}%)</span>
          </div>
          <div class="breakdown-track"><div class="breakdown-fill-primary" style="width:${pct}%"></div></div>
        `;
        archetypesEl.appendChild(row);
      }
    }

    if (raritiesEl) {
      raritiesEl.innerHTML = '';
      for (const item of data.rarities || []) {
        const pct = Math.round(((Number(item.count) || 0) / totalCards) * 100);
        const row = document.createElement('div');
        row.innerHTML = `
          <div class="flex justify-between text-xs font-mono font-semibold mb-1">
            <span>${escapeHtml(item.rarity)}</span>
            <span>${Number(item.count) || 0} (${pct}%)</span>
          </div>
          <div class="breakdown-track"><div class="breakdown-fill-secondary" style="width:${pct}%"></div></div>
        `;
        raritiesEl.appendChild(row);
      }
    }
  } catch (_err) {
    statusEl.textContent = 'Gagal memuat statistik database.';
    statusEl.hidden = false;
  }
}

async function loadInitialChipFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const slug = (params.get('chip') || '').trim();
  if (!slug) {
    return;
  }

  switchTab('forge');
  try {
    const response = await fetch(`/api/chips/${encodeURIComponent(slug)}`, { method: 'GET' });
    const data = await response.json();
    if (!response.ok || !data || !data.card) {
      showForgeError(`Kartu DevChip #${slug} tidak ditemukan (404).`);
      return;
    }

    forgeState.printedCard = data.card;
    const badgeEl = document.getElementById('forge-preview-badge');
    const metaEl = document.getElementById('forge-preview-meta');
    const previewContent = document.getElementById('forge-preview-content');
    const successBanner = document.getElementById('forge-success-banner');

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
      successBanner.textContent = `Menampilkan kartu DevChip #${data.card.slug} dari tautan unik.`;
    }
    showForgePanel('done');
  } catch (_err) {
    showForgeError('Gagal memuat kartu dari URL.');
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
    const modalHtml = `
      <div class="space-y-4">
        ${renderDevChipCard(data.card)}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button type="button" id="modal-download-btn" class="btn btn-primary w-full">
            <span>Download PNG</span>
          </button>
          <button type="button" id="modal-copy-link-btn" class="btn btn-secondary w-full">
            <span>Salin Link</span>
          </button>
        </div>
      </div>
    `;
    openModal(`DEVCHIP #${data.card.slug}`, modalHtml);

    const dlBtn = document.getElementById('modal-download-btn');
    if (dlBtn) {
      dlBtn.addEventListener('click', () => exportCardToPng(data.card));
    }
    const copyBtn = document.getElementById('modal-copy-link-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => copyCardLink(data.card.slug));
    }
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

  const forgeDownloadBtn = document.getElementById('forge-download-btn');
  if (forgeDownloadBtn) {
    forgeDownloadBtn.addEventListener('click', () => exportCardToPng(forgeState.printedCard));
  }

  const forgeCopyLinkBtn = document.getElementById('forge-copy-link-btn');
  if (forgeCopyLinkBtn) {
    forgeCopyLinkBtn.addEventListener('click', () => {
      if (forgeState.printedCard) {
        copyCardLink(forgeState.printedCard.slug);
      }
    });
  }

  const statsRefreshBtn = document.getElementById('stats-refresh-btn');
  if (statsRefreshBtn) {
    statsRefreshBtn.addEventListener('click', loadGlobalStats);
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
  loadInitialChipFromUrl();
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
  loadGalleryChips,
  loadGlobalStats,
  exportCardToPng,
  copyCardLink
};
