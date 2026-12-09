import React, { createContext, useContext, useEffect, useState } from 'react';

interface AmbientContextValue {
  ambientEnabled: boolean;
  reducedMotion: boolean;
  toggleAmbient: () => void;
  setAmbientEnabled: (val: boolean) => void;
}

const AmbientContext = createContext<AmbientContextValue | null>(null);

export function AmbientProvider({ children }: { children: React.ReactNode }) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = (matches: boolean) => {
      setReducedMotion(matches);
      if (matches) setAmbientEnabled(false);
    };
    apply(mq.matches);
    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const toggleAmbient = () => setAmbientEnabled((prev) => !prev);

  return (
    <AmbientContext.Provider
      value={{
        ambientEnabled,
        reducedMotion,
        toggleAmbient,
        setAmbientEnabled,
      }}
    >
      {children}
    </AmbientContext.Provider>
  );
}

export function useAmbient() {
  const ctx = useContext(AmbientContext);
  if (!ctx) {
    return {
      ambientEnabled: true,
      reducedMotion: false,
      toggleAmbient: () => {},
      setAmbientEnabled: () => {},
    };
  }
  return ctx;
}
