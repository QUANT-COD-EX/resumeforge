import { normalizeResume } from '../defaultData.js';
import { useState, useEffect, useRef, useCallback } from 'react';

// Persist on change so closing a stale tab cannot overwrite newer edits.
export function useLocalStorage(key, initialValue) {
  const [saveFailed, setSaveFailed] = useState(false);
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item === null || item === undefined) return initialValue;
      const parsed = JSON.parse(item);
      return typeof initialValue === 'object' ? normalizeResume(parsed, initialValue) :
        (Number.isInteger(parsed) && parsed >= 0 && parsed <= 7 ? parsed : initialValue);
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const valueRef = useRef(storedValue);
  const setValue = useCallback(value => {
    const next = typeof value === 'function' ? value(valueRef.current) : value;
    valueRef.current = next;
    setStoredValue(next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [key]);

  useEffect(() => {
    function sync(event) {
      if (event.key !== key || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        valueRef.current = typeof parsed === 'object' && parsed ? normalizeResume(parsed) : parsed;
        setStoredValue(valueRef.current);
        setSaveFailed(false);
      } catch { /* Ignore malformed writes from other tabs. */ }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key]);

  return [storedValue, setValue, saveFailed];
}
