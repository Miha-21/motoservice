import { getPushKey, savePushSubscription } from '../api/client';

export type PushState = 'unavailable' | 'blocked' | 'off' | 'on';

const isSupported = () =>
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!isSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Pošlje naročnino zaledju, ki jo pripiše prijavljenemu lastniku. */
async function save(subscription: PushSubscription): Promise<void> {
  const { endpoint, keys } = subscription.toJSON();
  await savePushSubscription({ endpoint, keys });
}

/** Stanje na tej napravi. Obstoječo naročnino v zaledju obnovi. */
export async function getPushState(): Promise<PushState> {
  if (!isSupported()) return 'unavailable';
  const { publicKey } = await getPushKey();
  if (!publicKey) return 'unavailable';
  if (Notification.permission === 'denied') return 'blocked';
  const subscription = await currentSubscription();
  if (!subscription) return 'off';
  await save(subscription);
  return 'on';
}

/** Vpraša za dovoljenje, zato jo pokliči ob kliku. */
export async function enablePush(): Promise<void> {
  if ((await Notification.requestPermission()) !== 'granted') return;
  const { publicKey } = await getPushKey();
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  await save(subscription);
}

/** Odjavi samo ta brskalnik, zaledje to ugotovi ob naslednjem pošiljanju. */
export async function disablePush(): Promise<void> {
  await (await currentSubscription())?.unsubscribe();
}
