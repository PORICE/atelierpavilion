import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actionsForRole,
  modulesForRole,
  roleCanAccessModule,
  roleCanPerformAction,
  tokenScopeRole,
} from '../src/shared/adminRbac.ts';

test('finance administrators cannot manage staff, settings or moderation', () => {
  const modules = modulesForRole('FINANCE_ADMIN');
  assert.equal(modules.includes('finance'), true);
  assert.equal(modules.includes('refunds'), true);
  assert.equal(modules.includes('staff'), false);
  assert.equal(modules.includes('settings'), false);
  assert.equal(modules.includes('moderation'), false);

  const actions = actionsForRole('FINANCE_ADMIN');
  assert.equal(actions.includes('refund'), true);
  assert.equal(actions.includes('payout'), true);
  assert.equal(actions.includes('create'), false);
  assert.equal(actions.includes('configure'), false);
});

test('moderators and customer care staff cannot approve financial actions', () => {
  assert.equal(roleCanAccessModule('MODERATOR', 'moderation'), true);
  assert.equal(roleCanAccessModule('MODERATOR', 'finance'), false);
  assert.equal(roleCanPerformAction('MODERATOR', 'approve', 'moderation'), true);
  assert.equal(roleCanPerformAction('MODERATOR', 'approve', 'finance'), false);

  assert.equal(roleCanAccessModule('CUSTOMER_CARE_ADMIN', 'customer_care'), true);
  assert.equal(roleCanAccessModule('CUSTOMER_CARE_ADMIN', 'refunds'), false);
  assert.equal(roleCanPerformAction('CUSTOMER_CARE_ADMIN', 'approve'), false);
});

test('server token scopes map onto the shared RBAC model', () => {
  assert.equal(tokenScopeRole('admin'), 'SUPER_ADMIN');
  assert.equal(tokenScopeRole('finance'), 'FINANCE_ADMIN');
  assert.equal(tokenScopeRole('operations'), 'SUPER_ADMIN');
});
