const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const initSqlPath = path.resolve(__dirname, '../../db/init.sql');
const initSql = fs.readFileSync(initSqlPath, 'utf8');

const EXPECTED_CATEGORIES = [
  'Vibe Coding',
  'Debugging',
  'Deployment',
  'UI & Aesthetics',
  'Workspace',
  'Cloud & Infra'
];

const VALID_ARCHETYPES = new Set([
  'midnight-architect',
  'prompt-sorcerer',
  'console-detective',
  'production-daredevil',
  'pixel-perfectionist',
  'docker-alchemist'
]);

const SCORE_KEYS = ['vibe', 'debug', 'speed', 'architecture', 'caffeine'];
const VALID_RARITIES = new Set(['Rare', 'Epic', 'Legendary', 'Mythic']);

function validateQuestionOptions(rawJson) {
  const options = JSON.parse(rawJson);
  assert.equal(Array.isArray(options), true);
  assert.equal(options.length, 4);

  const ids = options.map((opt) => opt.id);
  assert.deepEqual(ids, ['a', 'b', 'c', 'd']);

  for (const opt of options) {
    assert.equal(typeof opt.text, 'string');
    assert.ok(opt.text.trim().length > 0);
    assert.ok(VALID_ARCHETYPES.has(opt.archetype), `Invalid archetype: ${opt.archetype}`);
    assert.equal(typeof opt.scores, 'object');
    assert.notEqual(opt.scores, null);

    for (const key of SCORE_KEYS) {
      assert.equal(typeof opt.scores[key], 'number', `Missing numeric score ${key}`);
      assert.ok(Number.isFinite(opt.scores[key]));
    }
  }

  return options;
}

test('db/init.sql defines all required tables and indexes', () => {
  assert.match(initSql, /CREATE TABLE IF NOT EXISTS github_cache\b/);
  assert.match(initSql, /CREATE TABLE IF NOT EXISTS chips\b/);
  assert.match(initSql, /CREATE TABLE IF NOT EXISTS quiz_questions\b/);
  assert.match(initSql, /CREATE INDEX IF NOT EXISTS idx_chips_created_at\b/);
  assert.match(initSql, /CREATE INDEX IF NOT EXISTS idx_chips_rarity\b/);
  assert.match(initSql, /CREATE INDEX IF NOT EXISTS idx_chips_archetype\b/);
});

test('db/init.sql seeds exactly 60 valid quiz questions across 6 categories', () => {
  const questionPattern = /\('([a-z]{2}-\d{2})',\s*'([^']+)',\s*'([^']+)',\s*\$\$([\s\S]*?)\$\$::jsonb\)/g;
  const matches = [...initSql.matchAll(questionPattern)];

  assert.equal(matches.length, 60, `Expected 60 questions, found ${matches.length}`);

  const seenCodes = new Set();
  const categoryCounts = new Map(EXPECTED_CATEGORIES.map((cat) => [cat, 0]));

  for (const match of matches) {
    const [, code, category, question, rawOptions] = match;
    assert.equal(seenCodes.has(code), false, `Duplicate question code: ${code}`);
    seenCodes.add(code);

    assert.ok(categoryCounts.has(category), `Unexpected category: ${category}`);
    categoryCounts.set(category, categoryCounts.get(category) + 1);

    assert.ok(question.trim().length > 0, `Empty question text for ${code}`);
    validateQuestionOptions(rawOptions);
  }

  for (const category of EXPECTED_CATEGORIES) {
    assert.equal(
      categoryCounts.get(category),
      10,
      `Expected 10 questions for ${category}, got ${categoryCounts.get(category)}`
    );
  }
});

test('db/init.sql seeds 3 to 4 initial DevChip cards with valid stats and traits', () => {
  const chipPattern = /\(\s*'([a-z0-9-]+)',\s*'([^']+)',\s*'([^']+)',\s*(?:NULL|'[^']+'),\s*(\d+),\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*(\d+),\s*\$\$([\s\S]*?)\$\$::jsonb,\s*\$\$([\s\S]*?)\$\$::jsonb,\s*(\d+),\s*(\d+)\s*\)/g;
  const matches = [...initSql.matchAll(chipPattern)];

  assert.ok(matches.length >= 3 && matches.length <= 4, `Expected 3-4 seed chips, got ${matches.length}`);

  const seenSlugs = new Set();
  for (const match of matches) {
    const [, slug, , , , , archetypeKey, , , rarity, vibeScoreStr, rawStats, rawTraits] = match;
    assert.equal(seenSlugs.has(slug), false, `Duplicate seed slug: ${slug}`);
    seenSlugs.add(slug);

    assert.ok(VALID_ARCHETYPES.has(archetypeKey), `Invalid chip archetype: ${archetypeKey}`);
    assert.ok(VALID_RARITIES.has(rarity), `Invalid chip rarity: ${rarity}`);

    const vibeScore = Number(vibeScoreStr);
    assert.ok(vibeScore >= 45 && vibeScore <= 99, `Out of range vibe_score: ${vibeScore}`);

    const stats = JSON.parse(rawStats);
    for (const key of SCORE_KEYS) {
      assert.equal(typeof stats[key], 'number');
    }

    const traits = JSON.parse(rawTraits);
    assert.equal(Array.isArray(traits), true);
    assert.ok(traits.length >= 1 && traits.length <= 3);
  }
});

test('validateQuestionOptions rejects malformed JSON or invalid archetype', () => {
  assert.throws(() => validateQuestionOptions('{not-json'), SyntaxError);
  assert.throws(
    () =>
      validateQuestionOptions(
        JSON.stringify([
          {
            id: 'a',
            text: 'Valid',
            scores: { vibe: 10, debug: 10, speed: 10, architecture: 10, caffeine: 10 },
            archetype: 'unknown-archetype'
          },
          { id: 'b', text: 'B', scores: { vibe: 10, debug: 10, speed: 10, architecture: 10, caffeine: 10 }, archetype: 'prompt-sorcerer' },
          { id: 'c', text: 'C', scores: { vibe: 10, debug: 10, speed: 10, architecture: 10, caffeine: 10 }, archetype: 'prompt-sorcerer' },
          { id: 'd', text: 'D', scores: { vibe: 10, debug: 10, speed: 10, architecture: 10, caffeine: 10 }, archetype: 'prompt-sorcerer' }
        ])
      ),
    /Invalid archetype/
  );
});
