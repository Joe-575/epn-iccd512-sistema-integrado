import { createApp } from './app.js';
import { PORT } from './config/env.js';

const app = await createApp();

app.listen(PORT, () => {
  console.log(`\n===================================================================`);
  console.log(`  SGA-FIS-Integracion (Hub Express 5 + PostgreSQL Multi-Esquema)`);
  console.log(`  -> Portal y Shell Compartido: http://localhost:${PORT}`);
  console.log(`  -> Health Check del Hub:      http://localhost:${PORT}/api/v1/health`);
  console.log(`===================================================================\n`);
});
