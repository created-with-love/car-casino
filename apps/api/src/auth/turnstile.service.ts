import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { tr } from '../common/i18n';

/**
 * Cloudflare Turnstile (безкоштовний захист від ботів). Вимкнений, якщо ключі не задані,
 * тож локальна розробка працює без нього.
 */
@Injectable()
export class TurnstileService {
  private readonly log = new Logger(TurnstileService.name);
  readonly siteKey = process.env.TURNSTILE_SITE_KEY || undefined;
  private readonly secret = process.env.TURNSTILE_SECRET_KEY || undefined;

  get enabled() {
    return !!(this.siteKey && this.secret);
  }

  async verify(token: string | undefined, ip?: string) {
    if (!this.enabled) return;
    if (!token) throw new BadRequestException(tr('Підтвердь, що ти не бот', 'Please confirm you’re not a bot'));
    const body = new URLSearchParams({ secret: this.secret!, response: token });
    if (ip) body.set('remoteip', ip);
    try {
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
      const data = (await res.json()) as { success: boolean; 'error-codes'?: string[] };
      if (data.success) return;
      this.log.warn(`Turnstile rejected: ${data['error-codes']?.join(',')}`);
    } catch (e) {
      this.log.error(`Turnstile verification failed: ${e instanceof Error ? e.message : e}`);
    }
    throw new BadRequestException(
      tr('Перевірку на бота не пройдено. Онови сторінку і спробуй ще раз', 'The bot check failed. Reload the page and try again'),
    );
  }
}
