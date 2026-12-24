const app = require('./app');
const { PORT } = require('./config/env');

app.listen(PORT, () => {
  console.log(`\n=============================================================`);
  console.log(`  Portal Universitario Integrado EPN ejecutándose en:`);
  console.log(`  -> http://localhost:${PORT}`);
  console.log(`=============================================================\n`);
});
