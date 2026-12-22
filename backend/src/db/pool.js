import pg from 'pg';

const { Pool, types } = pg;
// Return DATE columns as YYYY-MM-DD strings so JSON/API consumers don't get timezone-shifted ISO timestamps.
types.setTypeParser(types.builtins.DATE, (value) => value);

if (!process.env.DATABASE_URL) {
  throw new Error('Thiếu DATABASE_URL. Hãy tạo backend/.env từ .env.example.');
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
pool.on('error', (error) => console.error('Lỗi kết nối PostgreSQL:', error.message));
