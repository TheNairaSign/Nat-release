import { screen } from '@testing-library/react-native';

import { EventMaterialBlock } from '../ui/EventMaterialBlock';
import { renderWithProviders } from '@/test/render';

describe('EventMaterialBlock', () => {
  it('turns the picked material black when the event takes several', async () => {
    await renderWithProviders(<EventMaterialBlock materials={['fabrics', 'clothes']} selectedMaterial="Clothes" />);
    expect(screen.getByTestId('where-material-picked')).toBeTruthy();
  });

  it('leaves a single material green', async () => {
    await renderWithProviders(<EventMaterialBlock materials={['organics']} selectedMaterial="Organics" />);
    expect(screen.queryByTestId('where-material-picked')).toBeNull();
  });
});
