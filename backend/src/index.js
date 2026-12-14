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
