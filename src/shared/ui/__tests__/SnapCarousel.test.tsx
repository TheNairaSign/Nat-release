import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SnapCarousel } from '../SnapCarousel';

async function setup() {
  const onActiveIndexChange = jest.fn();
  await render(
    <SnapCarousel activeIndex={0} onActiveIndexChange={onActiveIndexChange} cardWidthRatio={0.8} gap={10}>
      {[<Text key="a">Points</Text>, <Text key="b">Events</Text>]}
    </SnapCarousel>,
  );
  const scroller = screen.getByTestId('snap-carousel');
  await fireEvent(scroller, 'layout', { nativeEvent: { layout: { width: 400, height: 200, x: 0, y: 0 } } });
  return { scroller, onActiveIndexChange };
}

describe('SnapCarousel', () => {
  it('reports the card a slow drag settles on, with no fling to end it', async () => {
    const { scroller, onActiveIndexChange } = await setup();
    await fireEvent(scroller, 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 330, y: 0 }, velocity: { x: 0, y: 0 } } });
    expect(onActiveIndexChange).toHaveBeenCalledWith(1);
  });

  it('waits for the fling to end before reporting', async () => {
    const { scroller, onActiveIndexChange } = await setup();
    await fireEvent(scroller, 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 200, y: 0 }, velocity: { x: 2, y: 0 } } });
    expect(onActiveIndexChange).not.toHaveBeenCalled();
    await fireEvent(scroller, 'momentumScrollEnd', { nativeEvent: { contentOffset: { x: 330, y: 0 } } });
    expect(onActiveIndexChange).toHaveBeenCalledWith(1);
  });
});
