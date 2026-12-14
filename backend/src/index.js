const express = require('express');
const cors = require('cors');
const { pool, waitForDatabase } = require('./db');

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

async function startServer() {
  try {
    await waitForDatabase();
    app.listen(port);
  } catch (_err) {
    process.exit(1);
  }
}

startServer();
