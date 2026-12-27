import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ConnectionStates, type Connection } from 'mongoose';
import { Public } from '../auth/auth.decorators';
import { HealthDto } from './health.dto';

@Public()
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  @ApiOkResponse({ type: HealthDto })
  @ApiServiceUnavailableResponse({ type: HealthDto, description: 'Database is not connected' })
  check(@Res({ passthrough: true }) res: Response): HealthDto {
    const databaseUp = this.connection.readyState === ConnectionStates.connected;
    if (!databaseUp) res.status(HttpStatus.SERVICE_UNAVAILABLE);

    return {
      status: databaseUp ? 'ok' : 'error',
      database: databaseUp ? 'up' : 'down',
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }
}
