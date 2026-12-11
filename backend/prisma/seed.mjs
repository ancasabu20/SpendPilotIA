// Crea (o actualiza) el usuario demo que usa el frontend (DEMO_USER_ID en frontend/src/App.tsx).
// Uso:
//   npm run seed                                   -> crea el usuario con un número ficticio
//   DEMO_WHATSAPP=573001112233 npm run seed        -> crea/actualiza con tu número real
import pg from 'pg';

const DEMO_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Usuario Demo',
  whatsapp: process.env.DEMO_WHATSAPP ?? '573000000000',
};

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

await client.connect();
try {
  await client.query(
    `INSERT INTO "User" (id, name, whatsapp)
     VALUES ($1, $2, $3)
     ON CONFLICT (id) DO UPDATE
       SET whatsapp = CASE WHEN $4 THEN EXCLUDED.whatsapp ELSE "User".whatsapp END`,
    [DEMO_USER.id, DEMO_USER.name, DEMO_USER.whatsapp, Boolean(process.env.DEMO_WHATSAPP)],
  );
  const { rows } = await client.query('SELECT id, name, whatsapp FROM "User" WHERE id = $1', [
    DEMO_USER.id,
  ]);
  console.log('Usuario demo listo:', rows[0]);
} finally {
  await client.end();
}
