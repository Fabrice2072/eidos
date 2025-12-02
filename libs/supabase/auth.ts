import { createClient } from '@supabase/supabase-js';

// Créer un client Supabase pour la configuration de l'authentification
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Configuration des options d'authentification
export const authConfig = {
  providers: ['email'],
  redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
  emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
};

// Fonction pour vérifier si un email est autorisé
export const isEmailAllowed = (email: string) => {
  return email.endsWith('@zoi.com') || email === 'bonanmartin@gmail.com';
};

export { supabase }; 