const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { generateReservationCode, ALPHABET } = require('../src/codes');
const v = require('../src/validation');

describe('reservation codes', () => {
  test('are 9 characters from the unambiguous alphabet', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateReservationCode();
      expect(code).toHaveLength(9);
      for (const ch of code) expect(ALPHABET).toContain(ch);
    }
  });

  test('alphabet has no look-alike characters or duplicates', () => {
    expect(ALPHABET).not.toMatch(/[01IO]/);
    expect(new Set(ALPHABET).size).toBe(ALPHABET.length);
  });
});

describe('validation', () => {
  test('isoDate accepts real dates only', () => {
    expect(v.isoDate('2030-01-31', 'd')).toBe('2030-01-31');
    expect(() => v.isoDate('2030-02-30', 'd')).toThrow();
    expect(() => v.isoDate('31/01/2030', 'd')).toThrow();
  });

  test('positiveInt rejects non-integers', () => {
    expect(v.positiveInt('5', 'id')).toBe(5);
    expect(() => v.positiveInt('5 OR 1=1', 'id')).toThrow();
    expect(() => v.positiveInt('-1', 'id')).toThrow();
  });
});

describe('frontend escapeHtml (XSS protection)', () => {
  const context = { fetch: () => {}, document: {}, window: {}, sessionStorage: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'javascripts', 'common.js'), 'utf8'), context);

  test('neutralises HTML in database values', () => {
    const out = context.escapeHtml(`<img src=x onerror="alert('xss')">`);
    expect(out).toBe('&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;');
  });

  test('handles null/undefined', () => {
    expect(context.escapeHtml(null)).toBe('');
    expect(context.escapeHtml(undefined)).toBe('');
  });
});
