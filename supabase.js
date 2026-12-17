import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

const SUPABASE_URL =
  "https://sdmvsfwrkjfdmjimkxhv.supabase.co";

const SUPABASE_KEY = "sb_publishable_LeJHlPpSbl2QRm8F-5_ZHw_J-1-0oAI";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
