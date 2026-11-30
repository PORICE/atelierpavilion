import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeRentalProductPayload } from '../src/utils/firebaseValidation';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const rulesText = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, { properties: Record<string, { maxLength?: number; pattern?: string }> }>;
  firestore: Record<string, unknown>;
};

test('firestore.rules enforces default deny and verifies all blueprint collections', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /match \/private\/\{docId\}/);
  assert.match(rulesText, /match \/products\/\{productId\}/);
  assert.equal(Object.keys(blueprint.firestore).length, 3);
});

test('Dirty Dozen guards reject unauthenticated writes, owner spoofing, ghost keys, and PII leaks', () => {
  // 1 & 2: Verified authenticated account required for product create/update/delete
  assert.match(rulesText, /function isVerifiedUser\(\)\s*\{[^}]*request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /match \/products\/\{productId\}[\s\S]*allow create:\s*if isVerifiedUser\(\)/);

  // 3: Account doc existence check before posting product
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(request\.auth\.uid\)\)/);

  // 4 & 10: Owner identity integrity & immutability
  assert.match(rulesText, /incoming\(\)\.ownerUid == request\.auth\.uid/);
  assert.match(rulesText, /incoming\(\)\.ownerUid == existing\(\)\.ownerUid/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);

  // 5: Strict keys allowlist (no ghost fields)
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);

  // 6: No self-assigned admin privileges
  assert.match(rulesText, /match \/admins\/\{adminId\}[\s\S]*allow list, write:\s*if false;/);

  // 7: Path ID hardening
  assert.match(rulesText, /function isValidId\(id\)/);

  // 8: No blanket allow list on products or users; zero get()/exists() in allow list
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*allow list:\s*if false;/);
  const productsMatch = rulesText.match(/match \/products\/\{productId\}[\s\S]*$/);
  assert.ok(productsMatch);
  const listLine = productsMatch[0].match(/allow list:[^;]+;/);
  assert.ok(listLine);
  assert.doesNotMatch(listLine[0], /\b(get|exists)\(/);

  // 11: Strict server timestamps
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);

  // 12: Private PII subcollection strictly restricted to owner or admin
  assert.match(rulesText, /match \/private\/\{docId\}[\s\S]*allow get:\s*if isValidId\(userId\) && docId == 'info' && \(isOwner\(userId\) \|\| isAdmin\(\)\)/);
});

test('sanitizeRentalProductPayload enforces blueprint bounds and strips undefined keys', () => {
  const sanitized = sanitizeRentalProductPayload(
    {
      vendorId: 'vendor-starab',
      name: '  Oak Cross-Back Chair  ',
      category: 'Furniture & Seating',
      dailyRate: 1200,
      weekendRate: 2800,
      weeklyRate: undefined,
      stockQty: 20,
      minOrderQty: 50, // exceeds stockQty -> clamped to stockQty
      dimensions: '',
      material: '',
      description: 'A'.repeat(2500), // clamped to maxDescriptionLength (2000)
      imageUrl: '',
      visualPreset: 'bentwood_chair',
      isActive: true,
    },
    'prod-1700000000000',
    'firebaseUid123'
  );

  assert.equal(sanitized.minOrderQty, 20);
  assert.equal(sanitized.description.length, 2000);
  assert.equal('weeklyRate' in sanitized, false);
  assert.equal('imageUrl' in sanitized, false);
  assert.throws(() =>
    sanitizeRentalProductPayload(
      {
        vendorId: '../bad',
        name: 'Bad ID',
        category: 'Tents',
        dailyRate: 100,
        weekendRate: 200,
        stockQty: 5,
        minOrderQty: 1,
        dimensions: '1x1',
        material: 'Steel',
        description: 'Test',
        visualPreset: 'clearspan_pavilion',
        isActive: true,
      },
      'prod-1',
      'uid-1'
    )
  );
});
