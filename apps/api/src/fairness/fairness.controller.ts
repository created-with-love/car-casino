import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, Length } from 'class-validator';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { SessionUser } from '../auth/auth.service';
import { FairnessService } from './fairness.service';

class RotateDto {
  @IsOptional()
  @IsString()
  @Length(1, 64)
  clientSeed?: string;
}

@Controller('fairness')
@UseGuards(AuthGuard)
export class FairnessController {
  constructor(private readonly fairness: FairnessService) {}

  @Get()
  current(@CurrentUser() user: SessionUser) {
    return this.fairness.current(user.id);
  }

  @Post('rotate')
  @HttpCode(200)
  rotate(@CurrentUser() user: SessionUser, @Body() dto: RotateDto) {
    return this.fairness.rotate(user.id, dto.clientSeed);
  }
}
