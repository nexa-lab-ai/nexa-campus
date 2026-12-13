interface ImportMetaEnv {
  /** Canlı ofis (isteğe bağlı): Supabase proje adresi */
  readonly VITE_SUPABASE_URL?: string;
  /** Canlı ofis (isteğe bağlı): herkese açık, yalnız okuma yetkili anahtar (RLS yazmayı kapatır) */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
