const test = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeUsername,
  isValidGithubUsername,
  fetchGithubProfile
} = require('../src/githubService');

function createMockPool(rows = []) {
  const queries = [];
  return {
    queries,
    async query(sql, params) {
      queries.push({ sql, params });
      if (sql.startsWith('SELECT payload, cached_at')) {
        return { rows };
      }
      return { rows: [] };
    }
  };
}

test('normalizeUsername trims spaces, strips leading @, and lowercases', () => {
  assert.equal(normalizeUsername('  @Torvalds  '), 'torvalds');
  assert.equal(normalizeUsername('aldo-saman'), 'aldo-saman');
  assert.equal(normalizeUsername(null), '');
});

test('isValidGithubUsername accepts valid usernames and rejects invalid ones', () => {
  assert.equal(isValidGithubUsername('torvalds'), true);
  assert.equal(isValidGithubUsername('a'), true);
  assert.equal(isValidGithubUsername('aldo-saman-123'), true);

  assert.equal(isValidGithubUsername(''), false);
  assert.equal(isValidGithubUsername('-aldo'), false);
  assert.equal(isValidGithubUsername('aldo-'), false);
  assert.equal(isValidGithubUsername('invalid_user'), false);
  assert.equal(isValidGithubUsername('invalid$$$'), false);
  assert.equal(isValidGithubUsername('a'.repeat(40)), false);
});

test('fetchGithubProfile returns 400 for invalid username without querying DB', async () => {
  const pool = createMockPool();
  const result = await fetchGithubProfile('invalid--$$$', { pool });

  assert.equal(result.status, 400);
  assert.equal(result.error, 'Format username GitHub tidak valid.');
  assert.equal(pool.queries.length, 0);
});

test('fetchGithubProfile returns cached profile when cache is younger than 1 hour', async () => {
  const nowMs = Date.UTC(2026, 11, 14, 12, 0, 0);
  const cachedPayload = {
    username: 'torvalds',
    name: 'Linus Torvalds',
    avatar: 'https://avatars.githubusercontent.com/u/1024025?v=4',
    repos: 8,
    bio: ''
  };
  const pool = createMockPool([
    {
      payload: cachedPayload,
      cached_at: new Date(nowMs - 10 * 60 * 1000).toISOString()
    }
  ]);

  let fetchCalled = false;
  const result = await fetchGithubProfile('@Torvalds', {
    pool,
    nowMs,
    fetchImpl: async () => {
      fetchCalled = true;
      throw new Error('Should not fetch when cache is fresh');
    }
  });

  assert.equal(fetchCalled, false);
  assert.equal(result.status, 200);
  assert.equal(result.source, 'cache');
  assert.deepEqual(result.profile, cachedPayload);
  assert.deepEqual(pool.queries[0].params, ['torvalds']);
});

test('fetchGithubProfile fetches GitHub API and upserts cache when expired or missing', async () => {
  const nowMs = Date.UTC(2026, 11, 14, 12, 0, 0);
  const pool = createMockPool([
    {
      payload: { username: 'torvalds' },
      cached_at: new Date(nowMs - 2 * 60 * 60 * 1000).toISOString()
    }
  ]);

  const result = await fetchGithubProfile('torvalds', {
    pool,
    nowMs,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          login: 'torvalds',
          name: 'Linus Torvalds',
          avatar_url: 'https://avatars.githubusercontent.com/u/1024025?v=4',
          public_repos: 8,
          bio: 'Linux creator'
        };
      }
    })
  });

  assert.equal(result.status, 200);
  assert.equal(result.source, 'github');
  assert.equal(result.profile.username, 'torvalds');
  assert.equal(result.profile.repos, 8);
  assert.equal(pool.queries.length, 2);
  assert.match(pool.queries[1].sql, /INSERT INTO github_cache/);
  assert.equal(pool.queries[1].params[0], 'torvalds');
});

test('fetchGithubProfile maps 404, 403/429 rate limit, and network timeout cleanly', async () => {
  const pool = createMockPool([]);

  const notFound = await fetchGithubProfile('missing-user-999', {
    pool,
    fetchImpl: async () => ({ ok: false, status: 404 })
  });
  assert.equal(notFound.status, 404);
  assert.match(notFound.error, /404/);

  const rateLimited = await fetchGithubProfile('octocat', {
    pool,
    fetchImpl: async () => ({ ok: false, status: 403 })
  });
  assert.equal(rateLimited.status, 429);
  assert.match(rateLimited.error, /Batas permintaan GitHub API/);

  const timedOut = await fetchGithubProfile('octocat', {
    pool,
    fetchImpl: async () => {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    }
  });
  assert.equal(timedOut.status, 504);
  assert.match(timedOut.error, /terlalu lambat/i);
});
