import { expect, it } from 'vitest';

import { readAnswer, readMessage } from './wizardMessages';

it('reads a message, and how long a short one is shown', () => {
  expect(readMessage('a', { title: 'Ready', detailedMessage: '<b>Four</b>' })).toEqual({
    key: 'a',
    intent: 'info',
    title: 'Ready',
    text: null,
    details: '<b>Four</b>',
    timeout: null,
  });
  expect(readMessage('a', { toast: { timeout: 50 } }).timeout).toBe(50);
  expect(readMessage('a', { toast: {} }).timeout).toBe(10000);
});

it('reads what a workflow wants to change', () => {
  const update = { values: { parts: 4 }, messages: { ready: { title: 'Ready' } } };
  const actions = {
    First: { type: 'UpdateWizardContext', body: update },
    Other: { type: 'SendMail', body: { values: { parts: 5 } } },
  };
  const { values, messages } = readAnswer(actions);
  expect(values).toEqual([{ parts: 4 }]);
  expect(messages?.map(({ title }) => title)).toEqual(['Ready']);
});

it('tells saying nothing new from taking messages away', () => {
  const answer = (body: object) => readAnswer({ A: { type: 'UpdateWizardContext', body } });
  expect(answer({}).messages).toBeNull();
  expect(answer({ messages: {} }).messages).toEqual([]);
});
