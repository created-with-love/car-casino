import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.module';

@Controller('health')
@SkipThrottle()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Пінгує лоадер пробудження у web (ServerWake), щоб відрізнити сплячий Render від зламаного.
   * Навмисно без БД: інакше кожне відкриття сторінки будило б Neon і палило безкоштовні compute-години.
   */
  @Get()
  check() {
    return { status: 'ok' };
  }

  @Get('db')
  async db() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', db: 'up' };
    } catch {
      throw new ServiceUnavailableException({ status: 'error', db: 'down' });
    }
  }
}
