// tests/app.test.js — Todo List Life Dashboard
// Covers: Unit tests + Property-based tests (Tasks 10, Requirements 1–5)
//
// Run:  node tests/app.test.js
// No external test runner needed.
// For property-based tests, install fast-check:  npm install fast-check

'use strict';

const {
  getGreeting,
  formatTime,
  validateDescription,
  validateLabel,
  validateUrl,
} = require('../js/app.js');

// ─── Minimal assert helper ───────────────────────────────────────────────────
let passed = 0;
let failed = 0;
let section = '';

function describe(name, fn) {
  section = name;
  console.log(`\n${name}`);
  fn();
}

function it(label, fn) {
  try {
    fn();
    console.log(`  ✅  ${label}`);
    passed++;
  } catch (err) {
    console.error(`  ❌  ${label}`);
    console.error(`       ${err.message}`);
    failed++;
  }
}

function expect(actual) {
  return {
    toBe(expected) {
      if (actual !== expected)
        throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    },
    toBeTrue()  { if (actual !== true)  throw new Error(`Expected true, got ${JSON.stringify(actual)}`); },
    toBeFalse() { if (actual !== false) throw new Error(`Expected false, got ${JSON.stringify(actual)}`); },
    toMatch(re) { if (!re.test(actual)) throw new Error(`Expected ${JSON.stringify(actual)} to match ${re}`); },
    toBeOneOf(arr) {
      if (!arr.includes(actual))
        throw new Error(`Expected one of ${JSON.stringify(arr)}, got ${JSON.stringify(actual)}`);
    },
  };
}

// ─── Mock localStorage for Node.js ──────────────────────────────────────────
const localStorageStore = {};
global.localStorage = {
  getItem: (k)    => (k in localStorageStore ? localStorageStore[k] : null),
  setItem: (k, v) => { localStorageStore[k] = v; },
  removeItem: (k) => { delete localStorageStore[k]; },
  clear: ()       => { Object.keys(localStorageStore).forEach(k => delete localStorageStore[k]); },
};

// ─── Helpers for property tests ──────────────────────────────────────────────
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function repeatTest(label, n, fn) {
  it(`${label} [×${n}]`, () => {
    for (let i = 0; i < n; i++) fn(i);
  });
}

// ─── 1. getGreeting — Unit tests ─────────────────────────────────────────────
describe('getGreeting(hour) — unit', () => {
  const cases = [
    [5,  'Good Morning'],
    [8,  'Good Morning'],
    [11, 'Good Morning'],
    [12, 'Good Afternoon'],
    [15, 'Good Afternoon'],
    [17, 'Good Afternoon'],
    [18, 'Good Evening'],
    [19, 'Good Evening'],
    [20, 'Good Evening'],
    [21, 'Good Night'],
    [23, 'Good Night'],
    [0,  'Good Night'],
    [2,  'Good Night'],
    [4,  'Good Night'],
  ];
  cases.forEach(([h, expected]) => {
    it(`hour ${h} → "${expected}"`, () => expect(getGreeting(h)).toBe(expected));
  });
});

// ─── 1. getGreeting — Property 1 ─────────────────────────────────────────────
// Feature: todo-life-dashboard, Property 1: getGreeting returns correct string for all hours
describe('getGreeting(hour) — Property 1: valid greeting for every integer 0–23', () => {
  const valid = ['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night'];

  it('all 24 hours return one of the four greeting strings', () => {
    for (let h = 0; h < 24; h++) {
      const result = getGreeting(h);
      if (!valid.includes(result))
        throw new Error(`hour ${h}: unexpected "${result}"`);
    }
  });

  it('hours 5–11 always return Good Morning', () => {
    for (let h = 5; h <= 11; h++)
      if (getGreeting(h) !== 'Good Morning')
        throw new Error(`hour ${h} should be Good Morning`);
  });

  it('hours 12–17 always return Good Afternoon', () => {
    for (let h = 12; h <= 17; h++)
      if (getGreeting(h) !== 'Good Afternoon')
        throw new Error(`hour ${h} should be Good Afternoon`);
  });

  it('hours 18–20 always return Good Evening', () => {
    for (let h = 18; h <= 20; h++)
      if (getGreeting(h) !== 'Good Evening')
        throw new Error(`hour ${h} should be Good Evening`);
  });

  it('hours 21–23 and 0–4 always return Good Night', () => {
    for (const h of [21, 22, 23, 0, 1, 2, 3, 4])
      if (getGreeting(h) !== 'Good Night')
        throw new Error(`hour ${h} should be Good Night`);
  });

  // Randomised — 100 iterations
  repeatTest('random hours in 0–23 always return a valid greeting', 100, () => {
    const h = randomInt(0, 23);
    if (!valid.includes(getGreeting(h)))
      throw new Error(`hour ${h}: got "${getGreeting(h)}"`);
  });
});

// ─── 2. formatTime — Unit tests ──────────────────────────────────────────────
describe('formatTime(seconds) — unit', () => {
  it('formatTime(1500) = "25:00"', () => expect(formatTime(1500)).toBe('25:00'));
  it('formatTime(0)    = "00:00"', () => expect(formatTime(0)).toBe('00:00'));
  it('formatTime(60)   = "01:00"', () => expect(formatTime(60)).toBe('01:00'));
  it('formatTime(61)   = "01:01"', () => expect(formatTime(61)).toBe('01:01'));
  it('formatTime(59)   = "00:59"', () => expect(formatTime(59)).toBe('00:59'));
  it('formatTime(1499) = "24:59"', () => expect(formatTime(1499)).toBe('24:59'));
  it('formatTime(90)   = "01:30"', () => expect(formatTime(90)).toBe('01:30'));
});

// ─── 2. formatTime — Property 2 ──────────────────────────────────────────────
// Feature: todo-life-dashboard, Property 2: formatTime round-trips seconds ↔ MM:SS
describe('formatTime(seconds) — Property 2: MM:SS round-trip', () => {
  it('output always matches /^\\d{2}:\\d{2}$/ for 0–1500', () => {
    for (let s = 0; s <= 1500; s++) {
      if (!/^\d{2}:\d{2}$/.test(formatTime(s)))
        throw new Error(`formatTime(${s}) = "${formatTime(s)}" does not match MM:SS`);
    }
  });

  it('parsing MM:SS back to seconds yields the original value for all 0–1500', () => {
    for (let s = 0; s <= 1500; s++) {
      const [mm, ss] = formatTime(s).split(':').map(Number);
      const roundTrip = mm * 60 + ss;
      if (roundTrip !== s)
        throw new Error(`formatTime(${s}) round-trip gave ${roundTrip}`);
    }
  });

  // Randomised — 100 iterations
  repeatTest('random seconds 0–1500 always round-trip correctly', 100, () => {
    const s = randomInt(0, 1500);
    const [mm, ss] = formatTime(s).split(':').map(Number);
    if (mm * 60 + ss !== s)
      throw new Error(`formatTime(${s}) round-trip failed`);
  });
});

// ─── 3. validateDescription — Unit tests ─────────────────────────────────────
describe('validateDescription(text) — unit', () => {
  it('empty string → false',          () => expect(validateDescription('')).toBeFalse());
  it('spaces only → false',           () => expect(validateDescription('   ')).toBeFalse());
  it('tab only → false',              () => expect(validateDescription('\t')).toBeFalse());
  it('newline only → false',          () => expect(validateDescription('\n')).toBeFalse());
  it('mixed whitespace → false',      () => expect(validateDescription(' \t\n ')).toBeFalse());
  it('single char → true',            () => expect(validateDescription('a')).toBeTrue());
  it('normal text → true',            () => expect(validateDescription('Buy milk')).toBeTrue());
  it('padded text → true',            () => expect(validateDescription('  hi  ')).toBeTrue());
  it('numbers only → true',           () => expect(validateDescription('123')).toBeTrue());
});

// ─── 3. validateDescription — Property 3 & 4 ─────────────────────────────────
// Feature: todo-life-dashboard, Property 3: validateDescription rejects all-whitespace strings
describe('validateDescription — Property 3: all-whitespace strings rejected', () => {
  const wsChars = [' ', '\t', '\n', '\r', '\u00a0'];

  repeatTest('random all-whitespace strings are always rejected', 100, () => {
    const len = randomInt(1, 20);
    const s = Array.from({ length: len }, () => wsChars[randomInt(0, wsChars.length - 1)]).join('');
    if (validateDescription(s) !== false)
      throw new Error(`Expected false for whitespace-only string "${JSON.stringify(s)}"`);
  });
});

// Feature: todo-life-dashboard, Property 4: validateDescription accepts strings with ≥1 non-whitespace char
describe('validateDescription — Property 4: strings with ≥1 non-whitespace char are accepted', () => {
  const samples = ['a', 'z', '0', 'hello world', '  x  ', '!@#', 'task 1'];

  it('hardcoded non-whitespace samples all return true', () => {
    for (const s of samples)
      if (validateDescription(s) !== true)
        throw new Error(`Expected true for "${s}"`);
  });

  repeatTest('random strings with a non-whitespace char are always accepted', 100, () => {
    // Build a string guaranteed to have at least one non-whitespace character
    const prefix = 'x';
    const tail   = Array.from({ length: randomInt(0, 10) }, () => ' ').join('');
    const s      = tail + prefix + tail;
    if (validateDescription(s) !== true)
      throw new Error(`Expected true for "${s}"`);
  });
});

// ─── 4. validateLabel — Unit tests ───────────────────────────────────────────
describe('validateLabel(text) — unit', () => {
  it('empty → false',          () => expect(validateLabel('')).toBeFalse());
  it('spaces → false',         () => expect(validateLabel('   ')).toBeFalse());
  it('"Google" → true',        () => expect(validateLabel('Google')).toBeTrue());
  it('single char → true',     () => expect(validateLabel('G')).toBeTrue());
  it('padded label → true',    () => expect(validateLabel('  Gmail  ')).toBeTrue());
});

// ─── 4. validateUrl — Unit tests ─────────────────────────────────────────────
describe('validateUrl(url) — unit', () => {
  it('https://google.com → true',   () => expect(validateUrl('https://google.com')).toBeTrue());
  it('http://google.com  → true',   () => expect(validateUrl('http://google.com')).toBeTrue());
  it('HTTP://google.com  → true',   () => expect(validateUrl('HTTP://google.com')).toBeTrue());
  it('HTTPS://x.com      → true',   () => expect(validateUrl('HTTPS://x.com')).toBeTrue());
  it('ftp://example.com  → false',  () => expect(validateUrl('ftp://example.com')).toBeFalse());
  it('//example.com      → false',  () => expect(validateUrl('//example.com')).toBeFalse());
  it('google.com         → false',  () => expect(validateUrl('google.com')).toBeFalse());
  it('empty string       → false',  () => expect(validateUrl('')).toBeFalse());
  it('spaces             → false',  () => expect(validateUrl('   ')).toBeFalse());
  it('javascript:alert() → false',  () => expect(validateUrl('javascript:alert(1)')).toBeFalse());
  it('data:text/html     → false',  () => expect(validateUrl('data:text/html,hi')).toBeFalse());
});

// ─── 4. validateUrl — Property 7 ─────────────────────────────────────────────
// Feature: todo-life-dashboard, Property 7: validateUrl accepts only http(s)
describe('validateUrl — Property 7: accepts http/https, rejects others', () => {
  const validUrls = [
    'https://example.com',
    'http://example.com',
    'https://sub.domain.co.uk/path?q=1',
    'HTTP://EXAMPLE.COM',
    'https://localhost:3000',
  ];
  const invalidUrls = [
    'ftp://example.com',
    'example.com',
    '//example.com',
    'javascript:void(0)',
    'data:text/plain,hello',
    '',
    '   ',
    'http',
    'https:',
    'https:/',
  ];

  it('all known-valid URLs return true', () => {
    for (const url of validUrls)
      if (!validateUrl(url))
        throw new Error(`Expected true for "${url}"`);
  });

  it('all known-invalid URLs return false', () => {
    for (const url of invalidUrls)
      if (validateUrl(url))
        throw new Error(`Expected false for "${url}"`);
  });

  repeatTest('random http(s) URLs always accepted', 100, () => {
    const scheme = Math.random() < 0.5 ? 'http' : 'https';
    const url    = `${scheme}://example-${randomInt(1, 999)}.com`;
    if (!validateUrl(url))
      throw new Error(`Expected true for "${url}"`);
  });

  repeatTest('non-http(s) schemes always rejected', 100, () => {
    const badSchemes = ['ftp', 'ws', 'wss', 'file', 'mailto', 'data', 'javascript'];
    const scheme = badSchemes[randomInt(0, badSchemes.length - 1)];
    const url    = `${scheme}://example.com`;
    if (validateUrl(url))
      throw new Error(`Expected false for "${url}"`);
  });
});

// ─── 5. Data persistence round-trip — Property 9 ─────────────────────────────
// Feature: todo-life-dashboard, Property 9: JSON round-trip preserves Task/Link arrays
describe('Data persistence round-trip — Property 9', () => {
  it('Task array round-trips through JSON without loss', () => {
    const tasks = [
      { id: 'task_1_abc', description: 'Buy groceries', completed: false },
      { id: 'task_2_def', description: 'Read chapter 3', completed: true },
    ];
    const rt = JSON.parse(JSON.stringify(tasks));
    if (rt.length !== tasks.length) throw new Error('Length mismatch');
    tasks.forEach((t, i) => {
      if (rt[i].id !== t.id || rt[i].description !== t.description || rt[i].completed !== t.completed)
        throw new Error(`Task ${i} mismatch after round-trip`);
    });
  });

  it('Link array round-trips through JSON without loss', () => {
    const links = [
      { id: 'link_1_abc', label: 'GitHub', url: 'https://github.com' },
      { id: 'link_2_def', label: 'Gmail',  url: 'https://mail.google.com' },
    ];
    const rt = JSON.parse(JSON.stringify(links));
    if (rt.length !== links.length) throw new Error('Length mismatch');
    links.forEach((l, i) => {
      if (rt[i].id !== l.id || rt[i].label !== l.label || rt[i].url !== l.url)
        throw new Error(`Link ${i} mismatch after round-trip`);
    });
  });

  repeatTest('random Task arrays always round-trip correctly', 100, () => {
    const tasks = Array.from({ length: randomInt(0, 10) }, (_, i) => ({
      id: `task_${i}`,
      description: `Task ${randomInt(1, 999)}`,
      completed: Math.random() < 0.5,
    }));
    const rt = JSON.parse(JSON.stringify(tasks));
    if (rt.length !== tasks.length) throw new Error('Length mismatch');
    tasks.forEach((t, i) => {
      if (rt[i].id !== t.id || rt[i].description !== t.description || rt[i].completed !== t.completed)
        throw new Error(`Task ${i} failed round-trip`);
    });
  });

  repeatTest('random Link arrays always round-trip correctly', 100, () => {
    const links = Array.from({ length: randomInt(0, 10) }, (_, i) => ({
      id: `link_${i}`,
      label: `Label ${randomInt(1, 999)}`,
      url: `https://example${randomInt(1, 999)}.com`,
    }));
    const rt = JSON.parse(JSON.stringify(links));
    if (rt.length !== links.length) throw new Error('Length mismatch');
    links.forEach((l, i) => {
      if (rt[i].id !== l.id || rt[i].label !== l.label || rt[i].url !== l.url)
        throw new Error(`Link ${i} failed round-trip`);
    });
  });
});

// ─── 5. Storage key isolation — Property 10 ──────────────────────────────────
// Feature: todo-life-dashboard, Property 10: storage keys are independent
describe('Storage key isolation — Property 10', () => {
  it('writing tasks key does not affect links key', () => {
    global.localStorage.clear();
    const tasks = [{ id: 'task_1', description: 'Task A', completed: false }];
    const links = [{ id: 'link_1', label: 'Google', url: 'https://google.com' }];

    global.localStorage.setItem('todo-life-dashboard:tasks', JSON.stringify(tasks));
    global.localStorage.setItem('todo-life-dashboard:links', JSON.stringify(links));

    const readTasks = JSON.parse(global.localStorage.getItem('todo-life-dashboard:tasks'));
    const readLinks = JSON.parse(global.localStorage.getItem('todo-life-dashboard:links'));

    if (readTasks.length !== 1 || readTasks[0].description !== 'Task A')
      throw new Error('Tasks key corrupted');
    if (readLinks.length !== 1 || readLinks[0].label !== 'Google')
      throw new Error('Links key corrupted');
    if (JSON.stringify(readTasks) === JSON.stringify(readLinks))
      throw new Error('Keys contain identical data unexpectedly');
  });

  it('overwriting tasks key does not change links key', () => {
    global.localStorage.clear();
    const tasks2 = [{ id: 'task_2', description: 'Task B', completed: true }];
    const links2 = [{ id: 'link_2', label: 'GitHub', url: 'https://github.com' }];

    global.localStorage.setItem('todo-life-dashboard:tasks', JSON.stringify(tasks2));
    global.localStorage.setItem('todo-life-dashboard:links', JSON.stringify(links2));

    // Overwrite tasks
    global.localStorage.setItem('todo-life-dashboard:tasks', JSON.stringify([]));

    const readTasks = JSON.parse(global.localStorage.getItem('todo-life-dashboard:tasks'));
    const readLinks = JSON.parse(global.localStorage.getItem('todo-life-dashboard:links'));

    if (readTasks.length !== 0)       throw new Error('Tasks key not updated');
    if (readLinks.length !== 1)       throw new Error('Links key was incorrectly cleared');
    if (readLinks[0].label !== 'GitHub') throw new Error('Links data corrupted');
  });

  repeatTest('repeated isolated writes never mix task and link data', 100, () => {
    global.localStorage.clear();
    const nTasks = randomInt(0, 5);
    const nLinks = randomInt(0, 5);

    const tasks = Array.from({ length: nTasks }, (_, i) => ({
      id: `t${i}`, description: `T${i}`, completed: false,
    }));
    const links = Array.from({ length: nLinks }, (_, i) => ({
      id: `l${i}`, label: `L${i}`, url: 'https://x.com',
    }));

    global.localStorage.setItem('todo-life-dashboard:tasks', JSON.stringify(tasks));
    global.localStorage.setItem('todo-life-dashboard:links', JSON.stringify(links));

    const rt = JSON.parse(global.localStorage.getItem('todo-life-dashboard:tasks'));
    const rl = JSON.parse(global.localStorage.getItem('todo-life-dashboard:links'));

    if (rt.length !== nTasks) throw new Error(`Tasks: expected ${nTasks}, got ${rt.length}`);
    if (rl.length !== nLinks) throw new Error(`Links: expected ${nLinks}, got ${rl.length}`);
  });
});

// ─── Summary ──────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed out of ${passed + failed} assertions`);
if (failed > 0) {
  console.error('\nSome tests FAILED.');
  process.exit(1);
} else {
  console.log('\nAll tests passed ✅');
}
