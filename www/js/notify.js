// Notifications for all three platforms:
//  - Android (Capacitor): real scheduled notifications that fire even when the app is closed.
//  - Desktop (Electron): native OS notifications; the app keeps running in the tray.
//  - Browser/PWA: notifications while the app is open.

const cap = () => window.Capacitor;
export const platform =
  cap()?.isNativePlatform?.() ? 'android' :
  window.muninDesktop ? 'desktop' : 'web';

const LN = () => cap()?.Plugins?.LocalNotifications;

export async function requestPermission() {
  try {
    if (platform === 'android' && LN()) {
      const r = await LN().requestPermissions();
      return r.display === 'granted';
    }
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    return (await Notification.requestPermission()) === 'granted';
  } catch { return false; }
}

export async function permissionState() {
  try {
    if (platform === 'android' && LN()) return (await LN().checkPermissions()).display;
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission;
  } catch { return 'unsupported'; }
}

/** Show a notification right now (desktop/web; used by the in-app reminder loop). */
export function showNow(title, body, onClick) {
  try {
    if (platform === 'desktop') { window.muninDesktop.notify(title, body); return; }
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const n = new Notification(title, { body, icon: 'icons/icon-192.png', tag: title });
    n.onclick = () => { window.focus(); onClick?.(); n.close(); };
  } catch { /* notifications are best effort */ }
}

/**
 * Android only: (re)schedule concrete notifications for the coming days.
 * `occurrences` = [{ at: Date, title, body }]
 */
export async function scheduleAhead(occurrences) {
  if (platform !== 'android' || !LN()) return false;
  try {
    const pending = await LN().getPending();
    if (pending.notifications?.length) {
      await LN().cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
    }
    const now = Date.now();
    const list = occurrences
      .filter(o => o.at.getTime() > now)
      .slice(0, 400) // Android caps scheduled alarms per app
      .map((o, i) => ({
        id: i + 1,
        title: o.title,
        body: o.body,
        schedule: { at: o.at, allowWhileIdle: true },
        extra: { taskId: o.taskId },
      }));
    if (list.length) await LN().schedule({ notifications: list });
    return true;
  } catch (e) {
    console.warn('Could not schedule notifications', e);
    return false;
  }
}
