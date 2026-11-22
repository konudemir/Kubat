import { router } from 'expo-router';

import { initials } from '@/features/today/logic/today';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { Avatar } from './Avatar';

/** The signed-in user's avatar; tap opens Profile. Shown on every tab screen (TabScreen). */
export function ProfileAvatar({ size = 36 }: { size?: number }) {
  const name = useSettings((s) => s.name);
  const email = useSession((s) => s.session?.user.email ?? '');
  return <Avatar initials={initials(name, email)} size={size} onPress={() => router.push('/profile')} />;
}
