// Crea el usuario demo que usa el frontend (DEMO_USER_ID en frontend/src/App.tsx).
// Uso: node --env-file .env prisma/seed.mjs
import pg from 'pg';

const DEMO_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Usuario Demo',
  whatsapp: '573000000000',
};

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

await client.connect();
try {
  const { rowCount } = await client.query(
    `INSERT INTO "User" (id, name, whatsapp)
     VALUES ($1, $2, $3)
     ON CONFLICT (id) DO NOTHING`,
    [DEMO_USER.id, DEMO_USER.name, DEMO_USER.whatsapp],
  );
  console.log(rowCount ? 'Usuario demo creado.' : 'El usuario demo ya existía.');
} finally {
  await client.end();
}
