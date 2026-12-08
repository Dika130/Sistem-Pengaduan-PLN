import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isRealtimeAvailable = Boolean(url && publishableKey);

export const supabaseClient = isRealtimeAvailable
  ? createClient(url, publishableKey)
  : null;
