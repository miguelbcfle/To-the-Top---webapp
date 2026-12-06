import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CFA046] bg-[#1A130D]/92 font-bold text-[#F6DC92] shadow-sm transition hover:brightness-110 active:scale-[0.985] cursor-pointer ${
          compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CFA046] bg-[#1A130D]/92 font-bold text-[#F6DC92] shadow-sm transition hover:brightness-110 cursor-pointer ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
          }`}
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>Add to Home Screen</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-sm rounded-2xl border-2 border-[#CFA046] bg-[#1A130D] p-5 text-left text-[#FFF6E4] shadow-2xl">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F6DC92] hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <h3
                className="text-lg font-black text-[#F6DC92]"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                Install on iPhone &amp; iPad
              </h3>
              <ol className="mt-3 space-y-2.5 text-sm text-[#FFF6E4]/90">
                <li className="flex items-start gap-2">
                  <span className="font-black text-[#F6DC92]">1.</span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1 text-[#F6DC92]"><Share className="h-3.5 w-3.5" /> Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-black text-[#F6DC92]">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-[#F6DC92]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-black text-[#F6DC92]">3.</span>
                  <span>
                    Tap <strong className="text-[#F6DC92]">Add</strong> to launch full-screen like a native app.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[48px] w-full rounded-xl border border-[#CFA046] bg-[#2D1F11] text-sm font-extrabold text-[#F6DC92] hover:bg-[#3E2C19] cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed left-3 top-3 z-50 flex items-center gap-2 rounded-xl border border-[#CFA046] bg-[#1A130D]/95 px-3 py-2 text-xs font-bold text-[#F6DC92] shadow-lg">
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#FF8F8F]" />
      <span>Offline Mode — Local progress saved</span>
    </div>
  );
}
