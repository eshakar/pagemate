// Runs before the app is imported. These values win over nest-pagemate/.env.
Object.assign(process.env, {
  NODE_ENV: 'test',
  // One database per Jest worker, so test files can run at the same time.
  MONGODB_URI: `${process.env.TEST_MONGODB_SERVER ?? 'mongodb://localhost:27017'}/pagemate-test-${process.env.JEST_WORKER_ID}`,
  WEB_ORIGIN: 'http://localhost:3000',
  JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret',
  // Tests must never spend a real key.
  GEMINI_API_KEY: '',
  SARVAM_API_KEY: '',
  JWT_REFRESH_SECRET: 'test-refresh-secret-test-refresh-secret',
});
