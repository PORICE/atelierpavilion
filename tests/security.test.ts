import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateTotpCode,
  generateTotpSecret,
  hashPassword,
  maskEmail,
  parseCookieHeader,
  safeEqualString,
  verifyPassword,
  verifyTotp,
} from '../src/server/security.ts';

test('passwords are salted and verified without storing plaintext', () => {
  const first = hashPassword('LongEnoughPassword2026!');
  const second = hashPassword('LongEnoughPassword2026!');
  assert.notEqual(first, second);
  assert.equal(first.includes('LongEnoughPassword2026!'), false);
  assert.equal(verifyPassword('LongEnoughPassword2026!', first), true);
  assert.equal(verifyPassword('wrong-password', first), false);
});

test('TOTP codes verify within the allowed time window only', () => {
  const secret = generateTotpSecret();
  const now = Date.now();
  const current = generateTotpCode(secret, now);
  assert.ok(current);
  assert.equal(verifyTotp(secret, current!), true);
  assert.equal(verifyTotp(secret, '000000'), false);
  assert.equal(verifyTotp(secret, '12345'), false);
  assert.equal(verifyTotp(secret, current!, 0), true);
});

test('session cookies and email addresses are handled safely', () => {
  const cookies = parseCookieHeader('foo=bar; ap_admin_session=sess_1.token; baz=qux');
  assert.equal(cookies.ap_admin_session, 'sess_1.token');
  assert.equal(parseCookieHeader(undefined).ap_admin_session, undefined);
  assert.equal(safeEqualString('expected', 'expected'), true);
  assert.equal(safeEqualString('expected', 'different'), false);
  assert.equal(maskEmail('administrator@atelierpavilion.co.ke').includes('@'), true);
  assert.equal(maskEmail('administrator@atelierpavilion.co.ke').startsWith('a'), true);
});
