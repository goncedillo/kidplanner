import { jest } from '@jest/globals';
import { ScalewayEmailTransport } from './email-transport';

const config = {
  secret: 'secret',
  baseURL: 'http://localhost:3000',
  frontendOrigin: 'http://localhost:4300',
  googleClientId: 'google-client',
  googleClientSecret: 'google-secret',
  temEndpoint: 'https://tem.example.test/emails',
  temToken: 'tem-token',
  temSender: 'auth@example.test',
};

describe('ScalewayEmailTransport', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');

  afterEach(() => fetchMock.mockReset());
  afterAll(() => fetchMock.mockRestore());

  it('sends a six-digit OTP through the provider HTTPS API', async () => {
    // FR-G01, Q-10, D-29.
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }));

    await new ScalewayEmailTransport(config).sendOtp({
      to: 'admin@example.test',
      code: '123456',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      config.temEndpoint,
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer tem-token',
          'Content-Type': 'application/json',
        },
      }),
    );
    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init?.body as string)).toEqual(
      expect.objectContaining({
        to: [{ email: 'admin@example.test' }],
        text: expect.stringContaining('123456'),
      }),
    );
  });

  it('surfaces provider failures', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    await expect(
      new ScalewayEmailTransport(config).sendOtp({
        to: 'admin@example.test',
        code: '123456',
      }),
    ).rejects.toThrow('TEM request failed with status 503');
  });
});
