import { createClient } from '@supabase/supabase-js';
// Browser client. Safe to expose: all data access is protected by Row Level Security (see supabase/schema.sql).
export const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
