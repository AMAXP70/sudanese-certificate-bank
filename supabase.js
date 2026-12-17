import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

const SUPABASE_URL =
  "https://sdmvsfwrkjfdmjimkxhv.supabase.co";

const SUPABASE_KEY = "ضع_المفتاح_العام_هنا";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
