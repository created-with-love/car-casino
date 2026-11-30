import { Body, Controller, Get, HttpCode, Ip, Post, Req, Res, UseGuards } from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { SESSION_COOKIE } from '../common/constants';
import { WalletService } from '../wallet/wallet.service';
import { CredentialsDto, GoogleLoginDto } from './auth.dto';
import { AuthGuard, CurrentUser } from './auth.guard';
import { AuthService, type SessionUser } from './auth.service';
import { TurnstileService } from './turnstile.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly wallet: WalletService,
    private readonly turnstile: TurnstileService,
  ) {}

  /** Публічні налаштування для сторінки входу. */
  @Get('config')
  @SkipThrottle()
  config() {
    return {
      googleClientId: this.auth.googleClientId ?? null,
      turnstileSiteKey: this.turnstile.enabled ? this.turnstile.siteKey : null,
    };
  }

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(@Body() dto: CredentialsDto, @Ip() ip: string, @Res({ passthrough: true }) res: Response) {
    setSessionCookie(res, await this.auth.register(dto.username, dto.password, dto.captcha, ip));
    return { ok: true };
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(@Body() dto: CredentialsDto, @Ip() ip: string, @Res({ passthrough: true }) res: Response) {
    setSessionCookie(res, await this.auth.login(dto.username, dto.password, dto.captcha, ip));
    return { ok: true };
  }

  @Post('google')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async google(@Body() dto: GoogleLoginDto, @Res({ passthrough: true }) res: Response) {
    setSessionCookie(res, await this.auth.google(dto.credential));
    return { ok: true };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[SESSION_COOKIE]);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  async me(@CurrentUser() user: SessionUser) {
    return { user, wallet: await this.wallet.summary(user.id) };
  }
}

function setSessionCookie(res: Response, s: { token: string; expiresAt: Date }) {
  res.cookie(SESSION_COOKIE, s.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    expires: s.expiresAt,
    path: '/',
  });
}
