const crypto = require('node:crypto');
const { fetchGithubProfile } = require('./githubService');

const STACK_PRESETS = [
  'Node.js / Express',
  'React / Next.js',
  'Python / FastAPI',
  'Docker / Cloud',
  'Laravel / PHP',
  'Go / Rust'
];

const ARCHETYPES = {
  'midnight-architect': {
    title: 'Midnight Architect',
    tagline: 'Merancang sistem tahan banting di saat semua orang sudah tidur.',
    traits: ['Zero Bloat', 'System Thinker', 'Clean Diff']
  },
  'prompt-sorcerer': {
    title: 'Prompt Sorcerer',
    tagline: 'Mengubah kopi dan prompt presisi menjadi fitur utuh sebelum subuh.',
    traits: ['Prompt Craft', 'Fast Shipper', 'AI Co-Pilot']
  },
  'console-detective': {
    title: 'Console Detective',
    tagline: 'Melacak jejak bug sampai ke akar log tanpa panik.',
    traits: ['Root Cause', 'Log Hunter', 'Edge Guard']
  },
  'production-daredevil': {
    title: 'Production Daredevil',
    tagline: 'Deploy cepat sebelum demo sambil menjaga mental tetap dingin.',
    traits: ['Speed Runner', 'Hotfix Ready', 'Bold Push']
  },
  'pixel-perfectionist': {
    title: 'Pixel Perfectionist',
    tagline: 'Menolak gradient generik demi garis 2px yang tajam dan presisi.',
    traits: ['Anti Slop', '2px Border', '360px Safe']
  },
  'docker-alchemist': {
    title: 'Docker Alchemist',
    tagline: 'Menyatukan Nginx, Express, dan PostgreSQL hanya dengan satu perintah compose.',
    traits: ['Compose Wizard', 'Zero Drama', 'DB Ready']
  }
};

const STAT_KEYS = ['vibe', 'debug', 'speed', 'architecture', 'caffeine'];

function clampStat(value) {
  return Math.max(45, Math.min(99, Math.round(value)));
}

function determineRarity(vibeScore) {
  if (vibeScore >= 90) {
    return 'Mythic';
  }
  if (vibeScore >= 82) {
    return 'Legendary';
  }
  if (vibeScore >= 72) {
    return 'Epic';
  }
  return 'Rare';
}

function createSlug(username, randomBytesFn = crypto.randomBytes) {
  const cleanBase = String(username || 'dev')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 16) || 'dev';
  const suffix = randomBytesFn(2).toString('hex');
  return `${cleanBase}-${suffix}`;
}

async function getRandomQuizQuestions(pool) {
  const result = await pool.query(
    `SELECT id, code, category, question, options
     FROM (
       SELECT DISTINCT ON (category) id, code, category, question, options
       FROM quiz_questions
       WHERE is_active = TRUE
       ORDER BY category, RANDOM()
     ) selected
     ORDER BY id;`
  );

  const questions = result.rows.map((row) => ({
    id: row.id,
    code: row.code,
    category: row.category,
    question: row.question,
    options: Array.isArray(row.options)
      ? row.options.map((opt) => ({ id: opt.id, text: opt.text }))
      : []
  }));

  return {
    questions,
    stackPresets: STACK_PRESETS
  };
}

function evaluateAnswers(questionRows, answers, githubRepos = 0) {
  if (!Array.isArray(answers) || answers.length !== 6) {
    throw new Error('Wajib menjawab tepat 6 pertanyaan kuis.');
  }

  const questionMap = new Map(questionRows.map((row) => [Number(row.id), row]));
  const seenQuestionIds = new Set();
  const totals = {
    vibe: 0,
    debug: 0,
    speed: 0,
    architecture: 0,
    caffeine: 0
  };
  const archetypeVotes = new Map(Object.keys(ARCHETYPES).map((key) => [key, 0]));

  for (const answer of answers) {
    const qId = Number(answer && answer.questionId);
    const optId = typeof (answer && answer.optionId) === 'string' ? answer.optionId.trim() : '';

    if (!Number.isInteger(qId) || seenQuestionIds.has(qId) || !questionMap.has(qId)) {
      throw new Error('Daftar pertanyaan kuis tidak valid atau duplikat.');
    }
    seenQuestionIds.add(qId);

    const question = questionMap.get(qId);
    const selectedOption = Array.isArray(question.options)
      ? question.options.find((opt) => opt.id === optId)
      : null;

    if (!selectedOption) {
      throw new Error(`Opsi jawaban tidak valid untuk pertanyaan ${qId}.`);
    }

    for (const key of STAT_KEYS) {
      const weight = Number(selectedOption.scores && selectedOption.scores[key]) || 0;
      totals[key] += weight;
    }

    if (archetypeVotes.has(selectedOption.archetype)) {
      archetypeVotes.set(selectedOption.archetype, archetypeVotes.get(selectedOption.archetype) + 1);
    }
  }

  const repoBonus = Math.min(8, Math.max(0, Math.floor((Number(githubRepos) || 0) / 5)));
  const stats = {};
  let statSum = 0;

  for (const key of STAT_KEYS) {
    const scaled = 12 + Math.round(totals[key] * 0.68) + repoBonus;
    stats[key] = clampStat(scaled);
    statSum += stats[key];
  }

  const vibeScore = Math.round(statSum / STAT_KEYS.length);
  const rarity = determineRarity(vibeScore);

  let bestArchetype = 'midnight-architect';
  let bestVotes = -1;
  for (const [key, votes] of archetypeVotes.entries()) {
    if (votes > bestVotes) {
      bestVotes = votes;
      bestArchetype = key;
    }
  }

  const archetypeMeta = ARCHETYPES[bestArchetype];

  return {
    archetypeKey: bestArchetype,
    archetypeTitle: archetypeMeta.title,
    archetypeTagline: archetypeMeta.tagline,
    rarity,
    vibeScore,
    stats,
    traits: archetypeMeta.traits
  };
}

async function createChipCard(
  body,
  { pool, fetchGithubProfileFn = fetchGithubProfile, randomBytesFn = crypto.randomBytes } = {}
) {
  const displayName = typeof (body && body.displayName) === 'string' ? body.displayName.trim() : '';
  const githubUsername = typeof (body && body.githubUsername) === 'string' ? body.githubUsername.trim() : '';
  const primaryStack = typeof (body && body.primaryStack) === 'string' ? body.primaryStack.trim() : '';
  const answers = body && body.answers;

  if (!displayName || displayName.length > 80) {
    return { status: 400, error: 'Nama tampilan wajib diisi (maksimal 80 karakter).' };
  }
  if (!primaryStack || primaryStack.length > 80) {
    return { status: 400, error: 'Tech stack utama wajib diisi (maksimal 80 karakter).' };
  }
  if (!Array.isArray(answers) || answers.length !== 6) {
    return { status: 400, error: 'Wajib menjawab tepat 6 pertanyaan kuis.' };
  }

  const ghResult = await fetchGithubProfileFn(githubUsername, { pool });
  if (ghResult.error) {
    return { status: ghResult.status, error: ghResult.error };
  }

  const questionIds = answers.map((item) => Number(item && item.questionId));
  if (questionIds.some((id) => !Number.isInteger(id) || id <= 0) || new Set(questionIds).size !== 6) {
    return { status: 400, error: 'Daftar pertanyaan kuis harus berisi 6 ID unik.' };
  }

  const questionsResult = await pool.query(
    'SELECT id, code, category, question, options FROM quiz_questions WHERE id = ANY($1::int[]) AND is_active = TRUE;',
    [questionIds]
  );

  if (questionsResult.rows.length !== 6) {
    return { status: 400, error: 'Sebagian pertanyaan kuis tidak ditemukan atau tidak aktif.' };
  }

  let evaluated;
  try {
    evaluated = evaluateAnswers(questionsResult.rows, answers, ghResult.profile.repos);
  } catch (err) {
    return { status: 400, error: err.message };
  }

  const slug = createSlug(ghResult.profile.username, randomBytesFn);
  const insertResult = await pool.query(
    `INSERT INTO chips (
       slug, display_name, github_username, github_avatar, github_repos,
       primary_stack, archetype_key, archetype_title, archetype_tagline,
       rarity, vibe_score, stats, traits
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13::jsonb)
     RETURNING id, slug, display_name, github_username, github_avatar, github_repos,
               primary_stack, archetype_key, archetype_title, archetype_tagline,
               rarity, vibe_score, stats, traits, upvotes, views, created_at;`,
    [
      slug,
      displayName,
      ghResult.profile.username,
      ghResult.profile.avatar,
      ghResult.profile.repos,
      primaryStack,
      evaluated.archetypeKey,
      evaluated.archetypeTitle,
      evaluated.archetypeTagline,
      evaluated.rarity,
      evaluated.vibeScore,
      JSON.stringify(evaluated.stats),
      JSON.stringify(evaluated.traits)
    ]
  );

  return {
    status: 201,
    card: insertResult.rows[0]
  };
}

module.exports = {
  ARCHETYPES,
  STACK_PRESETS,
  clampStat,
  determineRarity,
  createSlug,
  getRandomQuizQuestions,
  evaluateAnswers,
  createChipCard
};
