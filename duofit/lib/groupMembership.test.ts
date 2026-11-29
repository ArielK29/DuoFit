import test from 'node:test';
import assert from 'node:assert/strict';
import { applyMembership } from './groupMembership.ts';

const state = () => ({
  groups: [
    { id: 'g1', name: 'ריצה בפארק', memberCount: 4 },
    { id: 'g2', name: 'קליסטניקס', memberCount: 1 },
  ],
  joinedIds: ['g2'],
});

test('applyMembership: after joining, the group is marked joined and gains one member', () => {
  const next = applyMembership(state(), 'g1', true);
  assert.deepEqual(next.joinedIds, ['g2', 'g1']);
  assert.equal(next.groups.find((g) => g.id === 'g1')?.memberCount, 5);
  assert.equal(next.groups.find((g) => g.id === 'g2')?.memberCount, 1);
});

test('applyMembership: after leaving, the group is no longer joined and loses one member', () => {
  const next = applyMembership(state(), 'g2', false);
  assert.deepEqual(next.joinedIds, []);
  assert.equal(next.groups.find((g) => g.id === 'g2')?.memberCount, 0);
});

test('applyMembership: joining a group already joined (or leaving one not joined) changes nothing', () => {
  const before = state();
  assert.equal(applyMembership(before, 'g2', true), before);
  assert.equal(applyMembership(before, 'g1', false), before);
});

test('applyMembership: the member count never goes below zero, other fields are kept', () => {
  const next = applyMembership({ groups: [{ id: 'g3', name: 'יוגה', memberCount: 0 }], joinedIds: ['g3'] }, 'g3', false);
  assert.deepEqual(next.groups, [{ id: 'g3', name: 'יוגה', memberCount: 0 }]);
});

test('applyMembership: a group missing from the list is still marked joined (it arrives with the reload)', () => {
  const next = applyMembership(state(), 'g9', true);
  assert.deepEqual(next.joinedIds, ['g2', 'g9']);
  assert.equal(next.groups.length, 2);
});
