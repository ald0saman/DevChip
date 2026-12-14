const test = require('node:test');
const assert = require('node:assert/strict');

const {
  clampStat,
  determineRarity,
  createSlug,
  getRandomQuizQuestions,
  evaluateAnswers,
  createChipCard
} = require('../src/quizService');

function buildMockQuestions() {
  return [1, 2, 3, 4, 5, 6].map((id) => ({
    id,
    code: `q-${id}`,
    category: `Cat ${id}`,
    question: `Question ${id}?`,
    options: [
      {
        id: 'a',
        text: 'Low',
        scores: { vibe: 0, debug: 0, speed: 0, architecture: 0, caffeine: 0 },
        archetype: 'midnight-architect'
      },
      {
        id: 'b',
        text: 'High',
        scores: { vibe: 15, debug: 15, speed: 15, architecture: 15, caffeine: 15 },
        archetype: 'docker-alchemist'
      },
      {
        id: 'c',
        text: 'Mid',
        scores: { vibe: 8, debug: 8, speed: 8, architecture: 8, caffeine: 8 },
        archetype: 'prompt-sorcerer'
      },
      {
        id: 'd',
        text: 'Max',
        scores: { vibe: 20, debug: 20, speed: 20, architecture: 20, caffeine: 20 },
        archetype: 'pixel-perfectionist'
      }
    ]
  }));
}

test('determineRarity maps boundary scores to Rare, Epic, Legendary, and Mythic', () => {
  assert.equal(determineRarity(45), 'Rare');
  assert.equal(determineRarity(71), 'Rare');
  assert.equal(determineRarity(72), 'Epic');
  assert.equal(determineRarity(81), 'Epic');
  assert.equal(determineRarity(82), 'Legendary');
  assert.equal(determineRarity(89), 'Legendary');
  assert.equal(determineRarity(90), 'Mythic');
  assert.equal(determineRarity(99), 'Mythic');
});

test('clampStat enforces 45-99 bounds and createSlug generates valid slug', () => {
  assert.equal(clampStat(12), 45);
  assert.equal(clampStat(77.4), 77);
  assert.equal(clampStat(140), 99);

  const slug = createSlug('Aldo.Saman_99', () => Buffer.from([0x4f, 0x2a]));
  assert.equal(slug, 'aldosaman99-4f2a');
  assert.ok(slug.length <= 40);
});

test('getRandomQuizQuestions strips scores and archetype from client options', async () => {
  const mockRows = buildMockQuestions();
  const pool = {
    async query() {
      return { rows: mockRows };
    }
  };

  const result = await getRandomQuizQuestions(pool);
  assert.equal(result.questions.length, 6);
  assert.ok(Array.isArray(result.stackPresets) && result.stackPresets.length === 6);
  for (const q of result.questions) {
    for (const opt of q.options) {
      assert.deepEqual(Object.keys(opt).sort(), ['id', 'text']);
    }
  }
});

test('evaluateAnswers clamps stats to 45-99, caps repo bonus at +8, and breaks ties deterministically', () => {
  const questions = buildMockQuestions();
  const lowAnswers = [1, 2, 3, 4, 5, 6].map((questionId) => ({ questionId, optionId: 'a' }));
  const lowResult = evaluateAnswers(questions, lowAnswers, 0);
  assert.deepEqual(lowResult.stats, {
    vibe: 45,
    debug: 45,
    speed: 45,
    architecture: 45,
    caffeine: 45
  });
  assert.equal(lowResult.rarity, 'Rare');
  assert.equal(lowResult.archetypeKey, 'midnight-architect');

  const highAnswers = [1, 2, 3, 4, 5, 6].map((questionId) => ({ questionId, optionId: 'd' }));
  const highResult = evaluateAnswers(questions, highAnswers, 200);
  assert.deepEqual(highResult.stats, {
    vibe: 99,
    debug: 99,
    speed: 99,
    architecture: 99,
    caffeine: 99
  });
  assert.equal(highResult.rarity, 'Mythic');
  assert.equal(highResult.archetypeKey, 'pixel-perfectionist');

  const tieAnswers = [
    { questionId: 1, optionId: 'a' },
    { questionId: 2, optionId: 'a' },
    { questionId: 3, optionId: 'a' },
    { questionId: 4, optionId: 'b' },
    { questionId: 5, optionId: 'b' },
    { questionId: 6, optionId: 'b' }
  ];
  const tieResult = evaluateAnswers(questions, tieAnswers, 10);
  assert.equal(tieResult.archetypeKey, 'midnight-architect');

  const midAnswers = [1, 2, 3, 4, 5, 6].map((questionId) => ({ questionId, optionId: 'c' }));
  const midResult = evaluateAnswers(questions, midAnswers, 10);
  assert.ok(midResult.vibeScore > 45 && midResult.vibeScore < 90, `Expected mid-range score, got ${midResult.vibeScore}`);
});

test('evaluateAnswers and createChipCard reject < 6 answers or invalid inputs', async () => {
  const questions = buildMockQuestions();
  assert.throws(
    () => evaluateAnswers(questions, [{ questionId: 1, optionId: 'a' }], 0),
    /tepat 6 pertanyaan/
  );
  assert.throws(
    () =>
      evaluateAnswers(
        questions,
        [1, 2, 3, 4, 5, 6].map((id) => ({ questionId: id, optionId: 'z' })),
        0
      ),
    /Opsi jawaban tidak valid/
  );

  const pool = {
    async query() {
      return { rows: [] };
    }
  };
  const badPayload = await createChipCard(
    {
      displayName: 'Aldo',
      githubUsername: 'torvalds',
      primaryStack: 'Node.js',
      answers: [{ questionId: 1, optionId: 'a' }]
    },
    { pool }
  );
  assert.equal(badPayload.status, 400);
});
