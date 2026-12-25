import { createScanSession, scanApi } from '../api/scan-api';

type Call = { path: string; method?: string; body?: unknown; token?: string };

const SESSION = {
  upload: { url: 'https://cloud/upload', fields: {} },
  ml: { baseUrl: 'https://ml', token: 'old', expiresAt: '' },
};

function http() {
  const calls: Call[] = [];
  return {
    calls,
    port: {
      request: async (call: Call) => {
        calls.push(call);
        if (call.path.endsWith('scan-session')) return { status: 200, body: { data: { ...SESSION, ml: { ...SESSION.ml, token: 'new' } } } };
        return { status: 200, body: { id: 'cart1', status: 'review', image_url: '', items: [{ tag: 3, label: 'milk' }] } };
      },
    },
  };
}

describe('tap the photo to add a missed grocery item', () => {
  it('asks the scan service for what is at the tapped point', async () => {
    const { port, calls } = http();
    const cart = await scanApi.addItemAt(port as never, SESSION, 'cart1', { x: 0.25, y: 0.75 });
    expect(cart.items.map((i) => i.tag)).toEqual([3]);
    expect(calls[0]).toEqual(
      expect.objectContaining({ path: 'https://ml/v1/carts/cart1/items', method: 'POST', body: { x: 0.25, y: 0.75 }, token: 'old' }),
    );
  });

  it("a guest's next pass carries on the same scan", async () => {
    const { port, calls } = http();
    await createScanSession(port as never, true, 'old');
    await createScanSession(port as never, false, 'old');
    expect(calls[0]).toEqual(expect.objectContaining({ path: '/grocery/guest-scan-session', body: { continueToken: 'old' } }));
    expect(calls[1]?.body).toBeUndefined();
  });
});
