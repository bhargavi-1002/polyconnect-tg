'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useToast } from './ToastProvider';

const STORAGE_KEY = 'sbtet_connect_saved_services_v1';

interface SavedContextValue {
  savedSlugs: string[];
  isSaved: (slug: string) => boolean;
  toggleSaved: (slug: string, title: string) => void;
}

const SavedServicesContext = createContext<SavedContextValue>({
  savedSlugs: [],
  isSaved: () => false,
  toggleSaved: () => {},
});

export function SavedServicesProvider({ children }: { children: React.ReactNode }) {
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSavedSlugs(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const isSaved = useCallback((slug: string) => savedSlugs.includes(slug), [savedSlugs]);

  const toggleSaved = useCallback(
    (slug: string, title: string) => {
      setSavedSlugs((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        showToast(exists ? `Removed ${title} from Saved` : `Saved ${title} for quick access`);
        return next;
      });
    },
    [showToast]
  );

  return (
    <SavedServicesContext.Provider value={{ savedSlugs, isSaved, toggleSaved }}>
      {children}
    </SavedServicesContext.Provider>
  );
}

export function useSavedServices() {
  return useContext(SavedServicesContext);
}
