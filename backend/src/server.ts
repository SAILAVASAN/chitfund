import { createApp } from './app.js';
import { env } from './config/env.js';
import { getDb } from './db/database.js';
import { AutomationService } from './modules/automation/automation.service.js';

getDb();

const app = createApp();
const automation = new AutomationService();

const server = app.listen(env.port, () => {
  console.log(`ChitFund API listening on http://localhost:${env.port}`);
});

const timer = setInterval(() => {
  try {
    automation.runCycle('SCHEDULER');
  } catch (err) {
    console.error('[AutomationScheduler]', err);
  }
}, env.automationIntervalMs);

function shutdown() {
  clearInterval(timer);
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
