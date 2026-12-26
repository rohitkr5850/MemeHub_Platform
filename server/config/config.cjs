const path = require('node:path');
const dotenv = require('dotenv');
const fs = require('node:fs');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const databaseConfig = {
  use_env_variable: 'DATABASE_URL',
  dialect: 'mysql',
  logging: false,
  dialectOptions: {
    ...(process.env.DATABASE_SSL === 'true'
      ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }
      : {}),
    ...(process.env.MYSQL_SERVER_PUBLIC_KEY_PATH
      ? { serverPublicKey: fs.readFileSync(process.env.MYSQL_SERVER_PUBLIC_KEY_PATH, 'utf8') }
      : {}),
  },
};

module.exports = {
  development: { ...databaseConfig },
  production: { ...databaseConfig },
};
