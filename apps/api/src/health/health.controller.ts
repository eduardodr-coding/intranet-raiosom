import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../common/auth/decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(@Res({ passthrough: true }) res: Response) {
    const db = await this.prisma.$queryRaw`SELECT 1`
      .then(() => 'ok' as const)
      .catch(() => 'erro' as const);
    if (db !== 'ok') res.status(503);
    return {
      status: db === 'ok' ? 'ok' : 'degradado',
      db,
      uptimeSeg: Math.round(process.uptime()),
    };
  }
}
