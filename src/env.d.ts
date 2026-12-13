interface ImportMetaEnv {
  /** Canlı ofis (isteğe bağlı): Supabase proje adresi */
  readonly VITE_SUPABASE_URL?: string;
  /** Canlı ofis (isteğe bağlı): herkese açık publishable anahtar, yalnız okur (RLS yazmayı kapatır) */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
