import { useSyncExternalStore } from 'react';

// There is no real sign-in: the "Signed in as" choice in the top bar is kept in localStorage
// and sent to the API with every request.
const STORAGE_KEY = 'sorrel.userId';
const listeners = new Set<() => void>();

export function getCurrentUserId(): number | null {
  const id = Number(localStorage.getItem(STORAGE_KEY));
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function setCurrentUserId(id: number): void {
  localStorage.setItem(STORAGE_KEY, String(id));
  listeners.forEach((listener) => listener());
}

// The storage event reports a choice made in another tab, so every open tab shows the same user.
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function useCurrentUserId(): number | null {
  return useSyncExternalStore(subscribe, getCurrentUserId);
}
