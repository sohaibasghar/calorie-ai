import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Response } from 'express';
import { DataSource } from 'typeorm';

/**
 * Liveness plus a real database check.
 *
 * Returns 503 when the database is unreachable, so a deploy check fails rather
 * than reporting a healthy process that cannot serve a single request. Discloses
 * nothing beyond up/down.
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Liveness and database reachability' })
  async check(@Res() response: Response): Promise<void> {
    let database: 'up' | 'down' = 'down';

    try {
      await this.dataSource.query('SELECT 1');
      database = 'up';
    } catch {
      // Deliberately swallowed: the status code carries the signal, and the
      // reason must not reach an unauthenticated caller.
      database = 'down';
    }

    response
      .status(
        database === 'up' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE,
      )
      .json({ status: database === 'up' ? 'ok' : 'degraded', database });
  }
}
