import { BadRequestException } from '@nestjs/common';
import { TurnstileService } from './turnstile.service';

describe('TurnstileService', () => {
  const env = { ...process.env };
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });
  afterEach(() => {
    process.env = { ...env };
  });

  const make = (enabled: boolean) => {
    if (enabled) {
      process.env.TURNSTILE_SITE_KEY = 'site';
      process.env.TURNSTILE_SECRET_KEY = 'secret';
    } else {
      delete process.env.TURNSTILE_SITE_KEY;
      delete process.env.TURNSTILE_SECRET_KEY;
    }
    return new TurnstileService();
  };

  it('без ключів вимкнений і нічого не перевіряє', async () => {
    const t = make(false);
    expect(t.enabled).toBe(false);
    await expect(t.verify(undefined)).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('з ключами вимагає токен', async () => {
    await expect(make(true).verify(undefined)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('успішна перевірка передає secret, токен та IP', async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ success: true }) });
    await make(true).verify('tok', '1.2.3.4');
    const body = fetchMock.mock.calls[0][1].body as URLSearchParams;
    expect(body.get('secret')).toBe('secret');
    expect(body.get('response')).toBe('tok');
    expect(body.get('remoteip')).toBe('1.2.3.4');
  });

  it('відхилений або недоступний Cloudflare → 400', async () => {
    fetchMock.mockResolvedValueOnce({ json: async () => ({ success: false, 'error-codes': ['invalid-input-response'] }) });
    await expect(make(true).verify('bad')).rejects.toBeInstanceOf(BadRequestException);
    fetchMock.mockRejectedValueOnce(new Error('network'));
    await expect(make(true).verify('tok')).rejects.toBeInstanceOf(BadRequestException);
  });
});
