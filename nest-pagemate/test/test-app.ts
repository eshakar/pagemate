import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

export const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct horse' };

export type TestApp = Awaited<ReturnType<typeof startTestApp>>;

/** Runs the whole app against the test database chosen in setup-env.js. */
export async function startTestApp(
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
) {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  const moduleRef = await customize(builder).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();

  const db = app.get<Connection>(getConnectionToken());
  if (!db.name.startsWith('pagemate-test-')) throw new Error(`Refusing to wipe "${db.name}"`);

  // Without its unique indexes the database would accept duplicates in the first tests.
  await Promise.all(Object.values(db.models).map((model) => model.init()));

  /** A client that keeps its cookies, like a browser. */
  const browser = () => request.agent(app.getHttpServer());

  return {
    app,
    browser,
    wipe: () => Promise.all(Object.values(db.collections).map((c) => c.deleteMany({}))),
    count: (collection: string) => db.collection(collection).countDocuments(),
    /** A browser that is logged in as a new user. */
    signUp: async (user: Partial<typeof asha> = {}) => {
      const agent = browser();
      await agent
        .post('/auth/register')
        .send({ ...asha, ...user })
        .expect(201);
      return agent;
    },
    stop: async () => {
      await db.dropDatabase();
      await app.close();
    },
  };
}
