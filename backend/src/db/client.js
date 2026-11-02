import pg from 'pg';
import {env} from '../config/env.js';

const {Pool} = pg;

// a pool, not a single client - this manages a set of reusable connections instead of opening/closing one per query. 
// every route/service imports this same 'pool' and reuses it.

export const pool = new Pool({
    connectionString: env.DATABSE_URL,
    ssl: {rejectUnauthorized: false}, // supabase requires ssl
    max: 10, 
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
});

// helper so every query in the app goes through one place
export async function query(text,params){
    const start = Date.now();
    const result = await pool.query(text,params);
    const duration = Date.now() - start;
    if(process.env.NODE_ENV !== 'production'){
        console.log('query executed', {text, duration, rows: result.rowCount});
    }
    return result;
}