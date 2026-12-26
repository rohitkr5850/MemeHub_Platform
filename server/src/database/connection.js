import dotenv from 'dotenv';
import { Sequelize } from 'sequelize';
import { readFileSync } from 'node:fs';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required. Add it to server/.env.');
}

export const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'mysql',
  logging: false,
  timezone: '+00:00',
  dialectOptions: {
    ...(process.env.DATABASE_SSL === 'true'
      ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }
      : {}),
    ...(process.env.MYSQL_SERVER_PUBLIC_KEY_PATH
      ? { serverPublicKey: readFileSync(process.env.MYSQL_SERVER_PUBLIC_KEY_PATH, 'utf8') }
      : {}),
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});
