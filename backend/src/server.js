import app from './app.js';
import { authConfig } from './config/auth.js';
import { closeDatabase, query, transaction } from './config/db.js';
import { whatsappConfig } from './services/whatsapp-cloud.js';
import { createWhatsAppOutbox } from './services/whatsapp-outbox.js';

authConfig();

const port = Number(process.env.PORT ?? 5000);
const host = '0.0.0.0';

const server = app.listen(port, host, () => {
  console.log(`InclusiveJobs API listening on port ${port}`);
});

const config=whatsappConfig();
const outbox=createWhatsAppOutbox({query,transaction},config);
let delivery;
const timer=config.notificationsEnabled ? setInterval(()=>{
  if (delivery) return;
  delivery=outbox.drain().catch(()=>console.error('WhatsApp notification processing failed.'))
    .finally(()=>{ delivery=undefined; });
},5000) : null;
timer?.unref();

function shutdown() {
  clearInterval(timer);
  server.close(async (error) => {
    try {
      await delivery;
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
