import { registerDevicePushToken } from '../api/notifications-api';
import type { HttpRequest } from '@/shared/ports/http';

describe('registerDevicePushToken', () => {
  it("saves the phone's token on the member's account, where pushes are sent from", async () => {
    const sent: HttpRequest[] = [];
    const ok = await registerDevicePushToken(
      { request: async (input: HttpRequest) => (sent.push(input), { status: 200, body: {} }) },
      { token: 'fcm-token-abcdefghijklmnopqrstuvwxyz', platform: 'android', deviceId: 'pixel-8' },
    );
    expect(ok).toBe(true);
    expect(sent[0]).toMatchObject({
      path: '/notifications/push-token',
      method: 'POST',
      body: { token: 'fcm-token-abcdefghijklmnopqrstuvwxyz', platform: 'android', deviceId: 'pixel-8' },
    });
  });

  it('reports a refused token', async () => {
    const ok = await registerDevicePushToken(
      { request: async () => ({ status: 404, body: {} }) },
      { token: 'fcm-token-abcdefghijklmnopqrstuvwxyz', platform: 'android' },
    );
    expect(ok).toBe(false);
  });
});
