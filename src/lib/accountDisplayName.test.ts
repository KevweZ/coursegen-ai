import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountHeaderInitial, accountHeaderName, isMasterAdminEmail } from './accountDisplayName.ts';

const MASTER = 'owner@nexcourse.ai';

test('master admin chip says Admin, not the personal name', () => {
  const user = { email: MASTER, user_metadata: { full_name: 'Kevwe Zoma' } };
  assert.equal(isMasterAdminEmail(user.email, MASTER), true);
  assert.equal(accountHeaderName(user, MASTER), 'Admin');
  assert.equal(accountHeaderInitial(user, MASTER), 'A');
});

test('other accounts keep their name on the chip', () => {
  const user = { email: 'author@example.com', user_metadata: { full_name: 'Jordan Lee' } };
  assert.equal(isMasterAdminEmail(user.email, MASTER), false);
  assert.equal(accountHeaderName(user, MASTER), 'Jordan Lee');
  assert.equal(accountHeaderInitial(user, MASTER), 'J');
});
