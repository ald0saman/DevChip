const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const CACHE_TTL_MS = 60 * 60 * 1000;
const GITHUB_TIMEOUT_MS = 4000;

function normalizeUsername(rawUsername) {
  if (typeof rawUsername !== 'string') {
    return '';
  }
  return rawUsername.trim().replace(/^@+/, '').toLowerCase();
}

function isValidGithubUsername(username) {
  return GITHUB_USERNAME_REGEX.test(username);
}

function isCacheFresh(cachedAt, nowMs = Date.now()) {
  const cachedTime = new Date(cachedAt).getTime();
  if (!Number.isFinite(cachedTime)) {
    return false;
  }
  const ageMs = nowMs - cachedTime;
  return ageMs >= 0 && ageMs < CACHE_TTL_MS;
}

/**
 * Validate a GitHub username, serve cached profile when fresh (< 1 hour),
 * or fetch from GitHub Public API with a 4-second timeout.
 */
async function fetchGithubProfile(rawUsername, { pool, fetchImpl = fetch, nowMs = Date.now() } = {}) {
  const username = normalizeUsername(rawUsername);
  if (!isValidGithubUsername(username)) {
    return {
      status: 400,
      error: 'Format username GitHub tidak valid.'
    };
  }

  const cachedResult = await pool.query(
    'SELECT payload, cached_at FROM github_cache WHERE username = $1;',
    [username]
  );

  if (cachedResult.rows.length > 0 && isCacheFresh(cachedResult.rows[0].cached_at, nowMs)) {
    return {
      status: 200,
      source: 'cache',
      profile: cachedResult.rows[0].payload
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);

  try {
    const response = await fetchImpl(
      `https://api.github.com/users/${encodeURIComponent(username)}`,
      {
        method: 'GET',
        headers: {
          'User-Agent': 'DevChip-App',
          Accept: 'application/vnd.github+json'
        },
        signal: controller.signal
      }
    );

    if (response.status === 404) {
      return {
        status: 404,
        error: 'Username GitHub tidak ditemukan (404). Periksa ejaan lalu coba lagi.'
      };
    }

    if (response.status === 403 || response.status === 429) {
      return {
        status: 429,
        error: 'Batas permintaan GitHub API tercapai. Coba lagi beberapa saat lagi.'
      };
    }

    if (!response.ok) {
      return {
        status: 502,
        error: 'Gagal mengambil profil dari GitHub API.'
      };
    }

    const data = await response.json();
    const profile = {
      username: typeof data.login === 'string' ? data.login.toLowerCase() : username,
      name: data.name || data.login || username,
      avatar: data.avatar_url || null,
      repos: Number.isFinite(data.public_repos) && data.public_repos >= 0 ? data.public_repos : 0,
      bio: typeof data.bio === 'string' ? data.bio : ''
    };

    await pool.query(
      `INSERT INTO github_cache (username, payload, cached_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (username)
       DO UPDATE SET payload = EXCLUDED.payload, cached_at = NOW();`,
      [username, JSON.stringify(profile)]
    );

    return {
      status: 200,
      source: 'github',
      profile
    };
  } catch (_err) {
    return {
      status: 504,
      error: 'Koneksi ke GitHub terlalu lambat atau terputus. Coba lagi.'
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = {
  normalizeUsername,
  isValidGithubUsername,
  isCacheFresh,
  fetchGithubProfile
};
