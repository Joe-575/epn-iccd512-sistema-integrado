require('dotenv').config();

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'epn_iccd512_gr1cc_secreto_integrado_2026B',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h',
  DATABASE_URL: process.env.DATABASE_URL || null
};
