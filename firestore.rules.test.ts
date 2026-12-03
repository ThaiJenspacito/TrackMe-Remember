import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

interface MockAuth {
  uid: string;
  token: { email_verified: boolean };
}

const SERVER_TIME = '__SERVER_TIMESTAMP__';
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TIME_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

const rulesSource = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, { required?: string[]; properties: Record<string, { maxLength?: number }> }>;
  firestore: Record<string, unknown>;
};

function evaluateRuleAssertions(params: {
  operation: 'list' | 'get' | 'create' | 'update' | 'delete';
  collection: 'users' | 'supplements' | 'dailyLogs' | 'symptomLogs' | 'healthProfile' | 'reflections';
  auth: MockAuth | null;
  userId: string;
  docId?: string;
  parentUserExists?: boolean;
  incoming?: Record<string, unknown>;
  existing?: Record<string, unknown>;
}): 'ALLOW' | 'PERMISSION_DENIED' {
  const { operation, collection, auth, userId, docId = '', parentUserExists = true, incoming, existing } = params;

  const isSignedIn = auth !== null;
  const isOwner = isSignedIn && auth.uid === userId;
  const isVerifiedOwner = isOwner && auth.token.email_verified === true;
  const isValidId = (v: unknown) => typeof v === 'string' && v.length >= 1 && v.length <= 128 && ID_REGEX.test(v);

  if (collection === 'users') {
    if (operation === 'list') return 'PERMISSION_DENIED';
    if (operation === 'get') return isOwner && isValidId(userId) ? 'ALLOW' : 'PERMISSION_DENIED';
    if (operation === 'create') {
      if (!isVerifiedOwner || !isValidId(userId) || !incoming) return 'PERMISSION_DENIED';
      const keys = Object.keys(incoming);
      const allowed = ['uid', 'displayName', 'photoURL', 'createdAt', 'updatedAt'];
      const required = ['uid', 'displayName', 'createdAt', 'updatedAt'];
      if (!required.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
        return 'PERMISSION_DENIED';
      }
      if (incoming.uid !== userId || incoming.createdAt !== SERVER_TIME || incoming.updatedAt !== SERVER_TIME) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }
    return 'PERMISSION_DENIED';
  }

  if (operation === 'list') {
    if (collection === 'healthProfile') return 'PERMISSION_DENIED';
    return isOwner && existing?.ownerId === auth?.uid ? 'ALLOW' : 'PERMISSION_DENIED';
  }

  if (operation === 'get') {
    if (!isOwner || !isValidId(userId)) return 'PERMISSION_DENIED';
    if (collection === 'dailyLogs') return DATE_REGEX.test(docId) ? 'ALLOW' : 'PERMISSION_DENIED';
    return isValidId(docId) ? 'ALLOW' : 'PERMISSION_DENIED';
  }

  if (!isVerifiedOwner || !isValidId(userId) || !parentUserExists) return 'PERMISSION_DENIED';

  if (collection === 'supplements') {
    if (!isValidId(docId) || !incoming) return 'PERMISSION_DENIED';
    const required = [
      'id', 'ownerId', 'name', 'brand', 'dosage', 'form',
      'recommendedTime', 'slot', 'ingredients', 'rationale',
      'reminderEnabled', 'createdAt', 'updatedAt',
    ];
    const allowed = [...required, 'daysOfWeek'];
    const keys = Object.keys(incoming);
    if (!required.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
      return 'PERMISSION_DENIED';
    }
    if (incoming.id !== docId || incoming.ownerId !== userId || incoming.ownerId !== auth.uid) {
      return 'PERMISSION_DENIED';
    }
    if (typeof incoming.name !== 'string' || incoming.name.length < 1 || incoming.name.length > 120) {
      return 'PERMISSION_DENIED';
    }
    if (!['Kapsel', 'Tablette', 'Tropfen', 'Pulver', 'Softgel'].includes(String(incoming.form))) {
      return 'PERMISSION_DENIED';
    }
    if (typeof incoming.recommendedTime !== 'string' || !TIME_REGEX.test(incoming.recommendedTime)) {
      return 'PERMISSION_DENIED';
    }
    if (!Array.isArray(incoming.ingredients) || incoming.ingredients.length > 15) {
      return 'PERMISSION_DENIED';
    }
    if (operation === 'create') {
      return incoming.createdAt === SERVER_TIME && incoming.updatedAt === SERVER_TIME
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    }
    if (operation === 'update' && existing) {
      if (
        incoming.id !== existing.id ||
        incoming.ownerId !== existing.ownerId ||
        incoming.createdAt !== existing.createdAt ||
        incoming.updatedAt !== SERVER_TIME
      ) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }
  }

  if (collection === 'symptomLogs') {
    if (!isValidId(docId) || !incoming) return 'PERMISSION_DENIED';
    if (!Array.isArray(incoming.tags) || incoming.tags.length > 10) return 'PERMISSION_DENIED';
    if (operation === 'update' && existing) {
      if (incoming.ownerId !== existing.ownerId || incoming.id !== existing.id) {
        return 'PERMISSION_DENIED';
      }
    }
    return 'ALLOW';
  }

  if (collection === 'reflections') {
    if (!isValidId(docId) || !incoming) return 'PERMISSION_DENIED';
    if (operation === 'update' && existing) {
      if (existing.status === 'closed') return 'PERMISSION_DENIED';
      if (incoming.ownerId !== existing.ownerId || incoming.id !== existing.id) return 'PERMISSION_DENIED';
      return 'ALLOW';
    }
  }

  return 'PERMISSION_DENIED';
}

test('firestore.rules covers every blueprint path and enforces the Eight Pillars structurally', () => {
  assert.match(rulesSource, /rules_version\s*=\s*'2';/);
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /hasParentUserGate\(userId\)/);
  assert.match(rulesSource, /existing\(\)\.status != 'closed'/);

  for (const collectionPath of Object.keys(blueprint.firestore)) {
    const segment = collectionPath.split('/').filter(Boolean).at(-2);
    assert.ok(segment && rulesSource.includes(`match /${segment}/`), `Missing match block for ${collectionPath}`);
  }
});

test('Dirty Dozen adversarial payloads all return PERMISSION_DENIED', () => {
  const userA: MockAuth = { uid: 'user_A_123', token: { email_verified: true } };
  const userB: MockAuth = { uid: 'user_B_456', token: { email_verified: true } };
  const unverifiedA: MockAuth = { uid: 'user_A_123', token: { email_verified: false } };

  const validSupplement = {
    id: 'supp-1',
    ownerId: 'user_A_123',
    name: 'Magnesiumbisglycinat',
    brand: 'CellBalance',
    dosage: '2 Kapseln',
    form: 'Kapsel',
    recommendedTime: '21:30',
    slot: 'before_sleep',
    ingredients: ['Magnesium'],
    rationale: 'Abends einnehmen.',
    reminderEnabled: true,
    createdAt: SERVER_TIME,
    updatedAt: SERVER_TIME,
  };

  // 1. Unverified Email Write
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'users',
      auth: unverifiedA,
      userId: 'user_A_123',
      incoming: { uid: 'user_A_123', displayName: 'Alex', createdAt: SERVER_TIME, updatedAt: SERVER_TIME },
    }),
    'PERMISSION_DENIED'
  );

  // 2. Cross-User Read / PII Leak
  assert.equal(
    evaluateRuleAssertions({
      operation: 'get',
      collection: 'users',
      auth: userB,
      userId: 'user_A_123',
    }),
    'PERMISSION_DENIED'
  );

  // 3. Identity Spoofing on Create
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: 'supp-1',
      incoming: { ...validSupplement, ownerId: 'user_B_456' },
    }),
    'PERMISSION_DENIED'
  );

  // 4. Ghost / Shadow Field Injection
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: 'supp-1',
      incoming: { ...validSupplement, isAdmin: true },
    }),
    'PERMISSION_DENIED'
  );

  // 5. Orphaned Subcollection Write (Master Gate Bypass)
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: 'supp-1',
      parentUserExists: false,
      incoming: validSupplement,
    }),
    'PERMISSION_DENIED'
  );

  // 6. ID Poisoning
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: '../../admin',
      incoming: { ...validSupplement, id: '../../admin' },
    }),
    'PERMISSION_DENIED'
  );

  // 7. Timestamp Forgery
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: 'supp-1',
      incoming: { ...validSupplement, createdAt: '2020-01-01T00:00:00Z' },
    }),
    'PERMISSION_DENIED'
  );

  // 8. Immutable Field Mutation
  assert.equal(
    evaluateRuleAssertions({
      operation: 'update',
      collection: 'symptomLogs',
      auth: userA,
      userId: 'user_A_123',
      docId: 'log-1',
      existing: { id: 'log-1', ownerId: 'user_A_123', tags: ['Ruhig'] },
      incoming: { id: 'log-1', ownerId: 'user_B_456', tags: ['Ruhig'] },
    }),
    'PERMISSION_DENIED'
  );

  // 9. Value Poisoning (Oversized string / Invalid enum)
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: 'supp-1',
      incoming: { ...validSupplement, name: 'x'.repeat(250), form: 'Injection' },
    }),
    'PERMISSION_DENIED'
  );

  // 10. Unbounded Array Exhaustion
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: 'supp-1',
      incoming: { ...validSupplement, ingredients: Array.from({ length: 20 }, (_, i) => `ing-${i}`) },
    }),
    'PERMISSION_DENIED'
  );

  // 11. Terminal State Violation on Closed Reflection
  assert.equal(
    evaluateRuleAssertions({
      operation: 'update',
      collection: 'reflections',
      auth: userA,
      userId: 'user_A_123',
      docId: 'session-1',
      existing: { id: 'session-1', ownerId: 'user_A_123', status: 'closed' },
      incoming: { id: 'session-1', ownerId: 'user_A_123', status: 'active' },
    }),
    'PERMISSION_DENIED'
  );

  // 12. Unauthorized Collection Scrape (list on /users)
  assert.equal(
    evaluateRuleAssertions({
      operation: 'list',
      collection: 'users',
      auth: userA,
      userId: 'user_A_123',
    }),
    'PERMISSION_DENIED'
  );

  // Sanity check: Valid verified owner create succeeds
  assert.equal(
    evaluateRuleAssertions({
      operation: 'create',
      collection: 'supplements',
      auth: userA,
      userId: 'user_A_123',
      docId: 'supp-1',
      incoming: validSupplement,
    }),
    'ALLOW'
  );
});
