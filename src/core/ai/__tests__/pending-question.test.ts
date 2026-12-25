import { pendingDivaQuestion, toPendingDivaQuestion } from '../pending-question';

describe('a guest question kept for after sign-in', () => {
  it('keeps the question and its context for an hour', () => {
    const kept = toPendingDivaQuestion('Where do batteries go?', { town: { name: 'Woodbridge' } }, 1000);
    expect(pendingDivaQuestion(kept, 1000 + 59 * 60 * 1000)).toEqual(kept);
    expect(pendingDivaQuestion(kept, 1000 + 61 * 60 * 1000)).toBeNull();
  });

  it('ignores anything that is not a question', () => {
    expect(pendingDivaQuestion(null)).toBeNull();
    expect(pendingDivaQuestion({ question: '  ', savedAt: Date.now() })).toBeNull();
    expect(pendingDivaQuestion('Where?')).toBeNull();
  });
});
