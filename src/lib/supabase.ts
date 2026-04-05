import { createClient } from '@supabase/supabase-js';

// IMPORTANT: Replace these with your actual Supabase project URL and Anon Key
// You can find these in your Supabase Dashboard under Settings > API
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || 'YOUR_SUPABASE_URL';
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * INSTRUCTIONS FOR CONNECTING SUPABASE:
 * 
 * 1. Create a free account at https://supabase.com
 * 2. Create a new project.
 * 3. Go to Project Settings -> API.
 * 4. Copy the "Project URL" and "anon public" key.
 * 5. Create a `.env` file in the root of this project and add:
 *    VITE_SUPABASE_URL=your_url_here
 *    VITE_SUPABASE_ANON_KEY=your_key_here
 * 6. Replace the mock functions in `src/services/dbService.ts` to use this `supabase` client.
 *    Example: 
 *    export const getUsers = async () => {
 *       const { data, error } = await supabase.from('users').select('*');
 *       return data;
 *    }
 */
