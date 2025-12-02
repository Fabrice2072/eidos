import React from 'react';
import { redirect } from 'next/navigation';
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export default async function AuthProtection({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createServerComponentClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    // Stocker l'URL actuelle pour rediriger après la connexion
    const currentPath = new URL(cookies().get('next-url')?.value || '/', 'http://localhost').pathname;
    redirect(`/signin?redirectTo=${encodeURIComponent(currentPath)}`);
  }

  return <>{children}</>;
} 