// Konfigurasi koneksi ke Supabase birthday-web
const SUPABASE_URL = 'https://zgfnxojmpvnjogbvudlf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_6QILHF7KPlmscQ5quSwF4A_hbtiw9Vy';

// Inisialisasi Supabase Client
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);