import React, { useState } from 'react';
import { Download, Smartphone, ChevronRight, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'card' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          onClick={handleClick}
          className="w-full bg-gradient-to-r from-[#162238] to-[#233a64] hover:from-[#1d2c48] hover:to-[#294373] rounded-xl sm:rounded-2xl px-4 py-3.5 flex items-center justify-between border border-blue-400/20 shadow-md group transition-all text-left"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0">
              <Download size={18} />
            </div>
            <div>
              <span className="block text-sm font-bold text-white tracking-tight">
                Install HARCO App
              </span>
              <span className="block text-[10px] font-medium text-blue-200/80">
                {isInstallable ? 'One-tap Android App Install' : 'Add to Mobile Home Screen'}
              </span>
            </div>
          </div>
          <ChevronRight size={18} className="text-blue-200 group-hover:translate-x-0.5 transition-transform" />
        </button>
      ) : (
        <button
          onClick={handleClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black uppercase tracking-wider shadow-sm transition-all active:scale-95"
        >
          <Download size={12} />
          <span>Install App</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl text-slate-900 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#162238] text-white flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 leading-tight">
                    Install HARCO TOURNAMENT
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {isIOS ? 'iPhone / iPad Guide' : 'Android Chrome Install'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-xs text-slate-700 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p>1. Safari browser ke bottom mein <strong>Share</strong> icon tap karein.</p>
                <p>2. Neeche scroll karke <strong>Add to Home Screen</strong> select karein.</p>
                <p>3. Top right par <strong>Add</strong> tap karein — HARCO App install ho jayega.</p>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-slate-700 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p>1. Agar app preview frame mein khula hai, to ise direct <strong>Chrome browser</strong> mein open karein.</p>
                <p>2. Chrome menu (<strong>⋮</strong>) tap karke <strong>Install app / Add to Home screen</strong> choose karein.</p>
                <p>3. HARCO TOURNAMENT full-screen mobile app ki tarah install ho jayega.</p>
              </div>
            )}

            <button
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full py-3 rounded-xl bg-[#162238] hover:bg-[#1f304f] text-white text-xs font-black uppercase tracking-wider transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
