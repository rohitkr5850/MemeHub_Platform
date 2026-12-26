import app from './app.js';
import { sequelize } from './database/connection.js';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set before starting the API');
}

const port = process.env.PORT || 5001;

sequelize
  .authenticate()
  .then(() => {
    console.log('Connected to MySQL');
    app.listen(port, '0.0.0.0', () => console.log(`Server running on port ${port}`));
  })
  .catch((error) => {
    console.error('MySQL connection failed:', error.message);
    process.exitCode = 1;
  });
