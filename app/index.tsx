import { Redirect } from 'expo-router';

import { useSession } from '@/lib/session';

/** Entry: route to the app (Today) or the sign-in screen. */
export default function Index() {
  const session = useSession((s) => s.session);
  return <Redirect href={session ? '/today' : '/sign-in'} />;
}
