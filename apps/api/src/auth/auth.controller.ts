import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { SESSION_COOKIE } from '../common/constants';
import { WalletService } from '../wallet/wallet.service';
import { CredentialsDto } from './auth.dto';
import { AuthGuard, CurrentUser } from './auth.guard';
import { AuthService, type SessionUser } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly wallet: WalletService,
  ) {}

  @Post('register')
  async register(@Body() dto: CredentialsDto, @Res({ passthrough: true }) res: Response) {
    setSessionCookie(res, await this.auth.register(dto.username, dto.password));
    return { ok: true };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: CredentialsDto, @Res({ passthrough: true }) res: Response) {
    setSessionCookie(res, await this.auth.login(dto.username, dto.password));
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
