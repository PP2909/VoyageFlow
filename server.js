const env = require('./server/config/env');
const { connectDb } = require('./server/config/db');
const { seedIfEmpty } = require('./server/utils/seed');
const app = require('./server/app');

async function startServer() {
  await connectDb();
  await seedIfEmpty();

  app.listen(env.port, () => {
    console.log(`VoyageFlow API server listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
