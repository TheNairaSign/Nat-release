import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { DEVICE_DIVA_CARDS_KEY, guidanceTown, type DiversionGuidance } from '@/core/ai';
import { AiScreen } from '@/features/ai';
import { createMemoryStore } from '@/shared/adapters/key-value-store.memory';
import { renderWithProviders } from '@/test/render';

const guidance = {
  item: 'battery',
  summary: 'Tape the ends.',
  steps: ['Tape the terminals'],
  elsewhere: [],
  caution: 'Never put batteries in the bin.',
  material: null,
};

function port() {
  return {
    request: async (call: { path: string }) => {
      if (call.path.includes('/ask')) {
        return { status: 200, body: { type: 'KNOWLEDGE', data: { answer: 'Here is how.', guidance } } };
      }
      return { status: 200, body: { data: [] } };
    },
  };
}

describe('saving a DiVA answer', () => {
  it('saves the card on the device, shows it under Saved, and removes it there', async () => {
    const kv = createMemoryStore();
    await renderWithProviders(<AiScreen />, { ports: { http: port(), kv } });
    await waitFor(() => expect(screen.getByTestId('ai-draft')).toBeTruthy());
    await fireEvent.changeText(screen.getByTestId('ai-draft'), 'How do I get rid of batteries?');
    await fireEvent.press(screen.getByTestId('ai-send'));
    await waitFor(() => expect(screen.getByTestId('ai-guidance-save')).toBeTruthy());
    expect(screen.getByText('Save')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('ai-guidance-save'));
    await waitFor(() => expect(screen.getByText('Saved')).toBeTruthy());
    expect(screen.getByTestId('ai-saved-count')).toBeTruthy();
    const stored = await kv.get<{ item: string }[]>(DEVICE_DIVA_CARDS_KEY);
    expect(stored?.map((c) => c.item)).toEqual(['battery']);

    await fireEvent.press(screen.getByTestId('ai-saved'));
    expect(screen.getByTestId('saved-sheet')).toBeTruthy();
    expect(screen.getByText('Battery')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('saved-card-remove'));
    await waitFor(() =>
      expect(screen.getByText(/Nothing saved yet/)).toBeTruthy(),
    );
  });
});

describe('guidanceTown', () => {
  const town = {
    town: {
      name: 'Woodbridge',
      bins: [{ name: 'Blue bin', takes: [{ material: 'paper', shapes: [] }], not: [] }],
    },
  };
  const card = (material: string | null, item: string): DiversionGuidance => ({
    item,
    summary: '',
    steps: [],
    elsewhere: [],
    material,
  } as DiversionGuidance);

  it("names the town when the answer follows one of its bin rules", () => {
    expect(guidanceTown(card('paper', 'newspaper'), 'Recycle it.', town)).toBe('Woodbridge');
  });

  it('names the town when the answer mentions one of its bins', () => {
    expect(guidanceTown(card(null, 'jar'), 'Put it in the blue bin.', town)).toBe('Woodbridge');
  });

  it('gives no town without a town in the question', () => {
    expect(guidanceTown(card('paper', 'newspaper'), 'Recycle it.', undefined)).toBeNull();
  });
});
