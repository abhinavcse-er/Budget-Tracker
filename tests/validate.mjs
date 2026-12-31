import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const scriptStart = html.indexOf('<script');
const scriptOpenEnd = html.indexOf('>', scriptStart);
const scriptEnd = html.indexOf('</script>', scriptOpenEnd);
assert.ok(scriptStart >= 0 && scriptOpenEnd > scriptStart && scriptEnd > scriptOpenEnd,
  'index.html must contain an inline application script');

const script = html.slice(scriptOpenEnd + 1, scriptEnd);
new Function(script);
console.log('PASS: inline JavaScript parses');

assert.doesNotMatch(script, /\bPASSWORD\s*=\s*['"]budget['"]/,
  'the old hard-coded passcode must not return');
assert.match(script, /ACCESS_KEY\s*=\s*['"]budgetTrackerAccess['"]/,
  'a separate device access record must be used');
assert.match(script, /ACCESS_MIN_LENGTH\s*=\s*8/,
  'device passcodes must be at least 8 characters');
assert.match(script, /IDLE_LOCK_MS\s*=\s*5\s*\*\s*60\s*\*\s*1000/,
  'the app must retain the five-minute idle lock');
assert.match(html, /id="pinConfirm"/,
  'first-time passcode setup must include a confirmation field');
assert.match(script, /budgetTrackerData/,
  'the existing local financial data key must be preserved');
console.log('PASS: access-gate safeguards and local data compatibility are present');

function extractFunction(name, prefix = 'function') {
  const start = script.indexOf(`${prefix} ${name}(`);
  assert.ok(start >= 0, `missing ${name} implementation`);
  const end = script.indexOf('\n}', start);
  assert.ok(end > start, `could not isolate ${name} implementation`);
  return script.slice(start, end + 2);
}
const deriveSource = extractFunction('deriveAccessHash', 'async function');
const equalSource = extractFunction('constantTimeEqual');
const deriveAccessHash = new Function('crypto', 'TextEncoder',
  `${deriveSource}; return deriveAccessHash;`)(webcrypto, TextEncoder);
const constantTimeEqual = new Function(
  `${equalSource}; return constantTimeEqual;`)();

const salt = Uint8Array.from({ length: 16 }, (_, i) => i + 1);
const passcode = 'Example-Only-2027!';
const first = await deriveAccessHash(passcode, salt, 100000);
const second = await deriveAccessHash(passcode, salt, 100000);
const wrong = await deriveAccessHash('not-the-passcode', salt, 100000);
assert.equal(first.length, 32, 'PBKDF2-SHA-256 verifier must be 256 bits');
assert.ok(constantTimeEqual(first, second), 'same passcode and salt must match');
assert.ok(!constantTimeEqual(first, wrong), 'wrong passcode must not match');
assert.ok(!constantTimeEqual(first, Uint8Array.from([...first].reverse())),
  'different verifier bytes must not match');
const anotherSalt = Uint8Array.from(salt, value => value ^ 0xff);
const salted = await deriveAccessHash(passcode, anotherSalt, 100000);
assert.ok(!constantTimeEqual(first, salted), 'different salts must produce different verifiers');
console.log('PASS: PBKDF2 verifier and comparison tests');

const validDateSource = extractFunction('validDate');
const validDate = new Function(`${validDateSource}; return validDate;`)();
assert.ok(validDate('2028-02-29'), 'a real leap-day date must be accepted');
assert.ok(!validDate('2027-02-29'), 'an impossible leap-day date must be rejected');
assert.ok(!validDate('2027-13-01'), 'an invalid month must be rejected');
console.log('PASS: strict calendar date validation');

const csvCellSource = extractFunction('csvCell');
const csvCell = new Function(`${csvCellSource}; return csvCell;`)();
assert.equal(csvCell('=1+1'), "\"'=1+1\"", 'formula-leading CSV cells must be neutralized');
assert.equal(csvCell('  @SUM(A1:A2)'), "\"'  @SUM(A1:A2)\"", 'whitespace-prefixed formulas must be neutralized');
assert.equal(csvCell('normal, value'), "\"normal, value\"", 'ordinary CSV text must remain valid');
console.log('PASS: CSV formula-injection protection');

const backupSource = extractFunction('validateBackup');
const validateBackup = new Function('validDate', `${backupSource}; return validateBackup;`)(validDate);
const safeBackup = validateBackup({ data: { plan: [{ month: 'Jan 2027', amount: 1200, paid: false }],
  transactions: [{ id: 1, type: 'expense', amount: 100, category: 'Food', date: '2027-01-02', note: '' }],
  goals: [{ id: 2, name: 'Laptop', target: 50000, saved: 1000, deadline: '2027-12-31' }] } });
assert.equal(safeBackup.transactions.length, 1);
assert.equal(safeBackup.goals.length, 1);
assert.throws(() => validateBackup({ plan: [], transactions: [{ type: 'other', amount: 5, category: 'x', date: '2027-01-01' }] }));
console.log('PASS: backup schema validation');

const saveSource = extractFunction('save');
const snapshotSource = extractFunction('snapshotData');
const rollbackSource = extractFunction('rollbackSave');
let failStorage = true;
const storageMock = { setItem() { if (failStorage) throw new Error('quota exceeded'); } };
const rollbackHarness = new Function('localStorage', 'KEY', 'alert', 'console',
  `let data = { amount: 100 }; ${saveSource}; ${snapshotSource}; ${rollbackSource};
   return { snapshotData, rollbackSave, setData(value) { data = value; }, getData() { return data; } };`)(
    storageMock, 'budgetTrackerData', () => {}, { error() {} });
const previousSnapshot = rollbackHarness.snapshotData();
rollbackHarness.setData({ amount: 250 });
assert.equal(rollbackHarness.rollbackSave(previousSnapshot), false,
  'a failed storage write must report failure');
assert.deepEqual(rollbackHarness.getData(), { amount: 100 },
  'a failed storage write must restore the previous in-memory data');
console.log('PASS: failed saves roll back in-memory financial data');
