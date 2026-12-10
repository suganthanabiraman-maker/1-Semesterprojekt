import pg from 'pg';                                              // bruges i 15, 21
import dotenv from 'dotenv';                                      // bruges i 4

dotenv.config();                                                  // læser .env-filen
const env = {                                                     // bruges i 15, 21
    host: process.env.PG_HOST,                                    // fra .env
    port: parseInt(process.env.PG_PORT),                          // fra .env
    database: process.env.PG_DATABASE,                            // fra .env
    user: process.env.PG_USER,                                    // fra .env
    password: process.env.PG_PASSWORD,                            // fra .env (ikke på GitHub)
    ssl: { rejectUnauthorized: false },
};

export async function connect() {                                 // kaldes fra createDb.js 1 → 4
    const client = new pg.Client(env);
    await client.connect();
    return client;
}
  
export function pool() {                                          // kaldes fra server.js 2 → 4
    return new pg.Pool(env);
}

