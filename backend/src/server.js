import app from './app.js';
import { authConfig } from './config/auth.js';
import { closeDatabase } from './config/db.js';

authConfig();

const port = Number(process.env.PORT ?? 5000);
const host = '0.0.0.0';

const server = app.listen(port, host, () => {
  console.log(`InclusiveJobs API listening on port ${port}`);
});

function shutdown() {
  server.close(async (error) => {
    try {
      await closeDatabase();
      if (error) process.exitCode = 1;
    } catch {
      console.error('Could not close the database pool cleanly.');
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
