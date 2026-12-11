import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const isRunningStandalone = (): boolean => {
  if (typeof window === 'undefined') return false;

  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
};

// Shared module-level PWA install state so early beforeinstallprompt events
// are never missed and all components stay synchronized.
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedIsInstalled: boolean = isRunningStandalone();
const subscribers = new Set<() => void>();

const notifySubscribers = () => {
  subscribers.forEach((cb) => cb());
};

if (typeof window !== 'undefined') {
  const syncStandaloneState = () => {
    const standalone = isRunningStandalone();
    if (standalone !== sharedIsInstalled) {
      sharedIsInstalled = standalone;
      if (standalone) {
        sharedDeferredPrompt = null;
      }
      notifySubscribers();
    }
  };

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    sharedDeferredPrompt = event as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    sharedIsInstalled = true;
    sharedDeferredPrompt = null;
    notifySubscribers();
  });

  ['(display-mode: standalone)', '(display-mode: fullscreen)', '(display-mode: minimal-ui)', '(display-mode: window-controls-overlay)'].forEach(
    (query) => {
      window.matchMedia(query).addEventListener?.('change', syncStandaloneState);
    }
  );
}

export function usePWAInstall() {
  const [, setTick] = useState(0);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const userAgent = window.navigator.userAgent || '';
    setIsAndroid(/android/i.test(userAgent));
    setIsIOS(/iphone|ipad|ipod/i.test(userAgent));

    // Re-evaluate standalone state on mount
    const standaloneNow = isRunningStandalone();
    if (standaloneNow && !sharedIsInstalled) {
      sharedIsInstalled = true;
      sharedDeferredPrompt = null;
    }

    const listener = () => setTick((t) => t + 1);
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    if (!sharedDeferredPrompt) return false;

    try {
      await sharedDeferredPrompt.prompt();
      const { outcome } = await sharedDeferredPrompt.userChoice;
      sharedDeferredPrompt = null;

      if (outcome === 'accepted') {
        sharedIsInstalled = true;
        notifySubscribers();
        return true;
      }
      notifySubscribers();
    } catch (error) {
      console.warn('SkyCast install prompt failed:', error);
    }

    return false;
  }, []);

  return {
    isInstallable: Boolean(sharedDeferredPrompt),
    isInstalled: sharedIsInstalled,
    isAndroid,
    isIOS,
    install,
  };
}
