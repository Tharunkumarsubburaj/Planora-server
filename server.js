import app from './app.js';
import { pool, verifyDatabaseConnection } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    await verifyDatabaseConnection();
  } catch (error) {
    console.error(`Could not connect to MySQL: ${error.message || error.code}`);
    console.error('Check server/.env and make sure database/database.sql has been imported.');
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  server.on('error', (error) => {
    console.error(`Could not start the server: ${error.message}`);
    process.exit(1);
  });

  const shutdown = () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start();
