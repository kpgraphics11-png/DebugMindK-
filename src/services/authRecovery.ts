import type { OfflineUserSnapshot } from './offlineDb.ts';

export interface RestoredRegistrationInput {
  name: string;
  email: string;
  password: string;
  institution: string;
  role: string;
}

export function buildRestoredRegistrationInput(
  email: string,
  password: string,
  snapshot: OfflineUserSnapshot,
): RestoredRegistrationInput {
  const cleanEmail = email.trim().toLowerCase();
  const profileName = (snapshot.profile?.name ?? '').trim();
  const emailLocalPart = cleanEmail.split('@')[0]?.trim() ?? '';

  const resolvedName = (
    profileName.length >= 2
      ? profileName
      : emailLocalPart.length >= 2
        ? emailLocalPart
        : 'DebugMind Learner'
  ).slice(0, 100);

  return {
    name: resolvedName,
    email: cleanEmail,
    password,
    institution: (snapshot.profile?.institution ?? '').trim().slice(0, 150),
    role: ((snapshot.profile?.role ?? '').trim() || 'Student').slice(0, 150),
  };
}
