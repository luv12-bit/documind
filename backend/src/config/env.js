import dotenv from 'dotenv';
dotenv.config();

function required(key) {
    const value = process.env[key];
    if (!value) throw new Error(`Missing required env var: ${key}`);
    return value;
}

export const env = {
    PORT: process.env.PORT || '4000',
    DATABSE_URL: required('DATABASE_URL'),
    SUPABASE_URL: required('SUPABASE_URL'),
    SUPABASE_ANON_KEY: required('SUPABASE_ANON_KEY'),
    SUPABASE_SERVICE_ROLE_KEY: required('SUPABASE_SERVICE_ROLE_KEY'),
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    RAG_SERVICE_URL: (process.env.RAG_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, ''),
    INTERNAL_API_KEY: required('INTERNAL_API_KEY'), // shared secret with the Python RAG service
};