import { sha256 } from 'js-sha256';
import type { User } from 'react-native-auth0';

type ProfileClaims = Pick<User, 'name' | 'givenName' | 'familyName' | 'nickname' | 'email' | 'picture'>;

export function getDisplayName(user: ProfileClaims | null | undefined) {
  const fullName = [user?.givenName?.trim(), user?.familyName?.trim()].filter(Boolean).join(' ');
  return user?.name?.trim() || fullName || user?.nickname?.trim();
}

export function getProfile(user: ProfileClaims | null | undefined) {
  const profileName = getDisplayName(user);
  const name = profileName || 'FinBuddy user';
  const initials = profileName?.split(/\s+/u)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase() || 'FB';

  const avatarUrls: string[] = [];
  const picture = user?.picture?.trim();
  if (picture?.startsWith('https://')) avatarUrls.push(picture);

  const email = user?.email?.trim().toLowerCase();
  if (email) {
    avatarUrls.push(`https://gravatar.com/avatar/${sha256(email)}?s=320&d=404`);
  }

  return { name, initials, avatarUrls };
}
