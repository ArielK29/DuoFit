import test from 'node:test';
import assert from 'node:assert/strict';
import { failureText, inviteAnswerFailureMessage, OLD_INVITE_MESSAGE } from './inviteAnswerError.ts';

test('inviteAnswerFailureMessage: an old invitation (no place from the list) gets a clear Hebrew message', () => {
  const serverError = { message: 'the meeting place must be chosen from the list of public places', code: '23514' };
  assert.equal(inviteAnswerFailureMessage(serverError), OLD_INVITE_MESSAGE);
  assert.equal(inviteAnswerFailureMessage(new Error('the meeting place must be chosen from the list of public places')), OLD_INVITE_MESSAGE);
  assert.match(OLD_INVITE_MESSAGE, /הזמנה חדשה/);
});

test('inviteAnswerFailureMessage: any other error gives no special text (the general message is used)', () => {
  assert.equal(inviteAnswerFailureMessage({ message: 'network request failed' }), undefined);
  assert.equal(inviteAnswerFailureMessage(null), undefined);
  assert.equal(inviteAnswerFailureMessage('the meeting place must be chosen'), undefined);
});

test('failureText: always a plain string, even when an error object is passed by mistake (this crashed iPhone build 45)', () => {
  assert.equal(failureText('טקסט'), 'טקסט');
  assert.match(failureText(undefined), /בדוק את החיבור/);
  assert.match(failureText({ message: 'x' } as unknown as string), /בדוק את החיבור/);
  assert.match(failureText(new Error('x') as unknown as string), /בדוק את החיבור/);
});
