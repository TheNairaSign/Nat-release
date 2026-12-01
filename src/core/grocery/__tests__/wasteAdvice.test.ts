import {
  buyLessText,
  foodName,
  needsAnswer,
  parseWasteStats,
  wasteSummary,
  wastedText,
} from '../index';

const food = (label: string, wasted: number, used: number, cooked = false) => ({ label, wasted, used, cooked });

describe('waste advice (web utils/groceryWasteAdvice)', () => {
  it('says fewer for things you count, less for the rest', () => {
    expect(buyLessText(food('eggs', 3, 1))).toBe('Buy fewer eggs: 3 of the 4 you had went to waste.');
    expect(buyLessText(food('milk', 2, 0))).toBe('Buy less milk: all 2 you had went to waste.');
    expect(buyLessText(food('hummus', 2, 1))).toMatch(/^Buy less hummus/);
  });

  it('tells leftovers to cook less', () => {
    expect(buyLessText(food('leftovers', 2, 0, true))).toBe('Cook a little less: 2 leftovers went to waste.');
  });

  it('names and counts a row', () => {
    expect(foodName(food('salad leaves', 2, 2))).toBe('Salad leaves');
    expect(wastedText(food('eggs', 3, 1))).toBe('3 of 4 wasted');
    expect(wastedText(food('leftovers', 2, 0))).toBe('2 wasted');
  });
});

describe('parseWasteStats food breakdown', () => {
  it('reads foods and buyLess, dropping malformed rows', () => {
    const stats = parseWasteStats({
      used: 3,
      wasted: 4,
      savedShare: 0.43,
      foods: [{ label: 'eggs', wasted: 3, used: 1, cooked: false }, { wasted: 1 }, null],
      buyLess: [{ label: 'eggs', wasted: 3, used: 1 }],
    });
    expect(stats?.foods).toEqual([{ label: 'eggs', wasted: 3, used: 1, cooked: false }]);
    expect(stats?.buyLess).toEqual([{ label: 'eggs', wasted: 3, used: 1, cooked: false }]);
  });

  it('an older server sends no breakdown: the card does not open', () => {
    const stats = parseWasteStats({ used: 1, wasted: 0, savedShare: 1 });
    expect(stats?.foods).toBeUndefined();
    expect(stats?.buyLess).toEqual([]);
  });
});

describe('wasteSummary', () => {
  const food = (label: string, wasted: number, used = 0, cooked = false) => ({
    label,
    wasted,
    used,
    cooked,
  });

  it('leads with what to buy less of, then how many other foods', () => {
    const bananas = food('bananas', 4, 1);
    expect(
      wasteSummary([bananas, food('milk', 1, 3), food('bread', 1), food('eggs', 1, 5)], [bananas]),
    ).toBe('Buy fewer bananas and 3 other foods');
    expect(wasteSummary([food('milk', 2)], [food('milk', 2)])).toBe('Buy less milk');
  });

  it('names the most wasted food when nothing is worth buying less of yet', () => {
    expect(wasteSummary([food('bread', 1), food('eggs', 1, 4)])).toBe(
      'Bread and 1 other food went to waste',
    );
  });

  it('says to cook less when leftovers lead, and nothing when nothing was wasted', () => {
    const leftovers = food('leftovers', 3, 0, true);
    expect(wasteSummary([leftovers, food('milk', 1)], [leftovers])).toBe(
      'Cook a little less, and buy less of 1 other food',
    );
    expect(wasteSummary([])).toBeNull();
  });
});

describe('needsAnswer', () => {
  const today = new Date(2026, 11, 1);
  it('asks for anything past its date that nobody has answered', () => {
    expect(needsAnswer({ status: 'expired', expiresOn: '2026-11-20' }, today)).toBe(true);
    expect(needsAnswer({ status: 'active', expiresOn: '2026-11-30' }, today)).toBe(true);
    expect(needsAnswer({ status: 'active', expiresOn: '2026-12-01' }, today)).toBe(false);
    expect(needsAnswer({ status: 'consumed', expiresOn: '2026-11-20' }, today)).toBe(false);
    expect(needsAnswer({ status: 'discarded', expiresOn: '2026-11-20' }, today)).toBe(false);
  });
});
