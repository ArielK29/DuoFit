import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPickerChange } from './pickerChange.ts';

const base = new Date(2026, 11, 14, 18, 0);

test('iPhone wheel: every turn updates the date and the wheel stays open (it closes only with the done button)', () => {
  const result = applyPickerChange('ios', 'date', base, { type: 'set' }, new Date(2026, 11, 20, 9, 30));
  assert.equal(result.close, false);
  assert.equal(result.next.getDate(), 20);
  assert.equal(result.next.getHours(), 18, 'turning the date wheel keeps the chosen time');
});

test('iPhone wheel: the time wheel changes only the time', () => {
  const result = applyPickerChange('ios', 'time', base, { type: 'set' }, new Date(2030, 0, 1, 7, 45));
  assert.equal(result.close, false);
  assert.equal(result.next.getDate(), 14);
  assert.equal(result.next.getHours(), 7);
  assert.equal(result.next.getMinutes(), 45);
});

test('Android dialog: OK sets the value and closes, cancel closes without a change', () => {
  const ok = applyPickerChange('android', 'date', base, { type: 'set' }, new Date(2026, 11, 22, 0, 0));
  assert.equal(ok.close, true);
  assert.equal(ok.next.getDate(), 22);
  const cancel = applyPickerChange('android', 'time', base, { type: 'dismissed' });
  assert.equal(cancel.close, true);
  assert.equal(cancel.next.getTime(), base.getTime());
});
