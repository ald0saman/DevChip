const express = require('express');
const cors = require('cors');
const { pool, waitForDatabase } = require('./db');
const { fetchGithubProfile } = require('./githubService');
const { getRandomQuizQuestions, createChipCard } = require('./quizService');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      status: 'ok',
      service: 'devchip-app',
      database: 'connected'
    });
  } catch (_err) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected'
    });
  }
});

app.get('/api/stats', async (_req, res) => {
  try {
    const [summaryResult, archetypesResult, raritiesResult] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*)::int AS total_cards,
           COALESCE(SUM(upvotes), 0)::int AS total_upvotes,
           COALESCE(SUM(views), 0)::int AS total_views,
           COALESCE(ROUND(AVG(vibe_score)), 0)::int AS avg_vibe_score
         FROM chips;`
      ),
      pool.query(
        `SELECT archetype_key, MAX(archetype_title) AS archetype_title, COUNT(*)::int AS count
         FROM chips
         GROUP BY archetype_key
         ORDER BY count DESC, archetype_key ASC;`
      ),
      pool.query(
        `SELECT rarity, COUNT(*)::int AS count
         FROM chips
         GROUP BY rarity
         ORDER BY count DESC, rarity ASC;`
      )
    ]);

    return res.status(200).json({
      summary: summaryResult.rows[0],
      archetypes: archetypesResult.rows,
      rarities: raritiesResult.rows
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Gagal memuat statistik global dari database.' });
  }
});

app.get('/api/github', (_req, res) => {
  res.status(400).json({ error: 'Format username GitHub tidak valid.' });
});

app.get('/api/github/:username', async (req, res) => {
  try {
    const result = await fetchGithubProfile(req.params.username, { pool });
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(200).json({
      source: result.source,
      profile: result.profile
    });
  } catch (_err) {
    return res.status(500).json({
      error: 'Terjadi kesalahan server saat memvalidasi profil GitHub.'
    });
  }
});

app.get('/api/quiz', async (_req, res) => {
  try {
    const data = await getRandomQuizQuestions(pool);
    return res.status(200).json(data);
  } catch (_err) {
    return res.status(500).json({
      error: 'Gagal memuat pertanyaan kuis dari database.'
    });
  }
});

const VALID_RARITIES = new Set(['Rare', 'Epic', 'Legendary', 'Mythic']);
const SLUG_REGEX = /^[a-z0-9-]{1,40}$/;

app.get('/api/chips', async (req, res) => {
  try {
    const rawRarity = typeof req.query.rarity === 'string' ? req.query.rarity.trim() : 'ALL';
    const rarity = rawRarity === '' ? 'ALL' : rawRarity;
    if (rarity !== 'ALL' && !VALID_RARITIES.has(rarity)) {
      return res.status(400).json({ error: 'Filter rarity tidak valid.' });
    }

    const rawSearch = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const conditions = [];
    const params = [];

    if (rarity !== 'ALL') {
      params.push(rarity);
      conditions.push(`rarity = $${params.length}`);
    }

    if (rawSearch) {
      const escapedSearch = rawSearch.replace(/[\\%_]/g, '\\$&');
      params.push(`%${escapedSearch}%`);
      const idx = params.length;
      conditions.push(
        `(display_name ILIKE $${idx} OR github_username ILIKE $${idx} OR primary_stack ILIKE $${idx} OR archetype_title ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT id, slug, display_name, github_username, github_avatar, github_repos,
              primary_stack, archetype_key, archetype_title, archetype_tagline,
              rarity, vibe_score, stats, traits, upvotes, views, created_at
       FROM (
         SELECT DISTINCT ON (LOWER(github_username))
                id, slug, display_name, github_username, github_avatar, github_repos,
                primary_stack, archetype_key, archetype_title, archetype_tagline,
                rarity, vibe_score, stats, traits, upvotes, views, created_at
         FROM chips
         ORDER BY LOWER(github_username), created_at DESC, id DESC
       ) latest_per_user
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT 48;`,
      params
    );

    return res.status(200).json({ chips: result.rows });
  } catch (_err) {
    return res.status(500).json({ error: 'Gagal mengambil daftar kartu DevChip.' });
  }
});

app.get('/api/chips/:slug', async (req, res) => {
  try {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    if (!SLUG_REGEX.test(slug)) {
      return res.status(400).json({ error: 'Format slug kartu tidak valid.' });
    }

    const result = await pool.query(
      `UPDATE chips
       SET views = views + 1
       WHERE slug = $1
       RETURNING id, slug, display_name, github_username, github_avatar, github_repos,
                 primary_stack, archetype_key, archetype_title, archetype_tagline,
                 rarity, vibe_score, stats, traits, upvotes, views, created_at;`,
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kartu DevChip tidak ditemukan.' });
    }

    return res.status(200).json({ card: result.rows[0] });
  } catch (_err) {
    return res.status(500).json({ error: 'Gagal memuat detail kartu DevChip.' });
  }
});

app.post('/api/chips/:slug/upvote', async (req, res) => {
  try {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    if (!SLUG_REGEX.test(slug)) {
      return res.status(400).json({ error: 'Format slug kartu tidak valid.' });
    }

    const result = await pool.query(
      `UPDATE chips
       SET upvotes = upvotes + 1
       WHERE slug = $1
       RETURNING id, slug, display_name, github_username, github_avatar, github_repos,
                 primary_stack, archetype_key, archetype_title, archetype_tagline,
                 rarity, vibe_score, stats, traits, upvotes, views, created_at;`,
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kartu DevChip tidak ditemukan.' });
    }

    return res.status(200).json({ card: result.rows[0] });
  } catch (_err) {
    return res.status(500).json({ error: 'Gagal mencatat upvote kartu.' });
  }
});

app.post('/api/chips', async (req, res) => {
  try {
    const result = await createChipCard(req.body, { pool });
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(201).json({ card: result.card });
  } catch (_err) {
    return res.status(500).json({
      error: 'Gagal mencetak kartu DevChip ke database.'
    });
  }
});

async function startServer() {
  try {
    await waitForDatabase();
    app.listen(port);
  } catch (_err) {
    process.exit(1);
  }
}

startServer();
