import React, { useState } from 'react';
import { Download, X, Smartphone, Monitor, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const AndroidDownloadBanner: React.FC = () => {
  const { isInstallable, isInstalled, isAndroid, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('skycast_install_banner_dismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [showModal, setShowModal] = useState<boolean>(false);

  // Never show any install suggestion inside an already-installed standalone app
  if (isInstalled || dismissed) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    // When the browser prompt hasn't fired yet or is on iOS Safari, show step-by-step guidance
    setShowModal(true);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('skycast_install_banner_dismissed', 'true');
    } catch {}
  };

  const DeviceIcon = isAndroid || isIOS ? Smartphone : Monitor;

  return (
    <>
      <div className="w-full rounded-2xl bg-gradient-to-r from-emerald-950/85 via-[#062638]/90 to-slate-900/90 backdrop-blur-md border border-emerald-500/40 p-3.5 sm:p-4 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in slide-in-from-top-2">
        {/* Glow decorative accent */}
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-3 z-10">
          <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 flex-shrink-0">
            <DeviceIcon className="w-6 h-6" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-display text-sm font-bold text-white tracking-tight">
                {isAndroid || isIOS ? 'Install SkyCast on your Phone' : 'Install SkyCast App'}
              </h4>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-500/40">
                PWA Web App
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 font-normal">
              Install SkyCast for one-tap launch, fast offline access, and live satellite radar telemetry with automatic updates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center z-10">
          <button
            onClick={handleInstallClick}
            className="water-droplet-btn flex items-center gap-1.5 px-4 py-2 rounded-full text-emerald-300 font-bold text-xs shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Install App</span>
          </button>

          <button
            onClick={handleDismiss}
            className="water-droplet-btn p-2 rounded-full text-slate-400 hover:text-white cursor-pointer"
            title="Dismiss suggestion"
            aria-label="Dismiss install suggestion"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* In-app modal for manual installation steps when native prompt isn't directly available */}
      {showModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#09152b] border border-[#D8E4ED] dark:border-emerald-500/40 p-5 sm:p-6 shadow-2xl text-[#172B3A] dark:text-slate-100">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#D8E4ED] dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30">
                  <DeviceIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#172B3A] dark:text-white">Install SkyCast</h3>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Auto-Updating Web App</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl hover:bg-[#F4F8FC] dark:hover:bg-slate-800 text-[#687D8F] hover:text-[#172B3A] dark:hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="mt-4 space-y-2.5 text-xs text-[#172B3A] dark:text-slate-300">
                <p className="font-medium text-[#172B3A] dark:text-slate-200">To install SkyCast on iPhone or iPad:</p>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px]">1</span>
                  <span>Open this SkyCast website in <strong>Safari</strong>.</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#00AFCB] text-white flex items-center justify-center font-bold text-[11px]">2</span>
                  <span>Tap the <Share className="inline w-3.5 h-3.5 mx-0.5 text-[#00AFCB]" /> <strong>Share</strong> button in the browser bar.</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-bold text-[11px]">3</span>
                  <span>Scroll down and tap <strong>Add to Home Screen</strong>.</span>
                </div>
              </div>
            ) : isAndroid ? (
              <div className="mt-4 space-y-2.5 text-xs text-[#172B3A] dark:text-slate-300">
                <p className="font-medium text-[#172B3A] dark:text-slate-200">To install SkyCast from Google Chrome on Android:</p>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px]">1</span>
                  <span>Open this SkyCast website in <strong>Google Chrome</strong>.</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#00AFCB] text-white flex items-center justify-center font-bold text-[11px]">2</span>
                  <span>Tap the Chrome menu button (<strong>⋮</strong> in top right).</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-bold text-[11px]">3</span>
                  <span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong> and confirm.</span>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs text-[#172B3A] dark:text-slate-300">
                <p className="font-medium text-[#172B3A] dark:text-slate-200">To install SkyCast on Desktop (Chrome or Edge):</p>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px]">1</span>
                  <span>Look for the <strong>Install</strong> icon in the right side of your address bar.</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#00AFCB] text-white flex items-center justify-center font-bold text-[11px]">2</span>
                  <span>Or open browser menu (<strong>⋮</strong> / <strong>⋯</strong>) &rarr; <strong>Apps</strong> / <strong>Install SkyCast</strong>.</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D8E4ED] dark:border-slate-800">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-bold text-[11px]">3</span>
                  <span>Confirm installation to launch SkyCast as a standalone app.</span>
                </div>
              </div>
            )}

            <p className="mt-3 text-[11px] text-[#526779] dark:text-slate-400">
              SkyCast runs in its own app window and automatically updates whenever new features deploy.
            </p>

            <button
              onClick={() => setShowModal(false)}
              className="mt-5 w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer shadow-md"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
