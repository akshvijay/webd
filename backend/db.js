// MySQL connection. Defaults match backend/schema.sql; environment variables override them.
import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host: process.env.DB_HOST ?? '127.0.0.1',
  user: process.env.DB_USER ?? 'medivault',
  password: process.env.DB_PASS ?? 'medivault',
  database: process.env.DB_NAME ?? 'medivault',
  charset: 'utf8mb4',
  dateStrings: true, // keep dates as 'YYYY-MM-DD' text, as the app does
});

// Reject values that do not fit a column instead of silently changing them.
pool.on('connection', (connection) => {
  connection.query("SET SESSION sql_mode = 'STRICT_ALL_TABLES'");
});

/** An error whose message is safe to show to the user. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
