import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../src/app.setup';
import { HealthController } from '../src/health/health.controller';

describe('GET /health', () => {
  const connection = { readyState: 1 };
  const webOrigin = 'http://localhost:3000';
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ ignoreEnvFile: true, load: [() => ({ WEB_ORIGIN: webOrigin })] }),
      ],
      controllers: [HealthController],
      providers: [{ provide: getConnectionToken(), useValue: connection }],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('returns 200 when the database is connected, and allows the web origin', async () => {
    connection.readyState = 1;
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
    expect(res.headers['access-control-allow-origin']).toBe(webOrigin);
  });

  it('returns 503 when the database is down', async () => {
    connection.readyState = 0;
    const res = await request(app.getHttpServer()).get('/health').expect(503);
    expect(res.body).toMatchObject({ status: 'error', database: 'down' });
  });

  it('serves Swagger docs', () => request(app.getHttpServer()).get('/api/docs').expect(200));
});
