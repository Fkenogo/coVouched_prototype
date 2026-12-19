import { CACHE_PREF_KEY, DEMO_STORAGE_KEY, DemoState, createInitialDemoState } from '../domain';

export function loadDemoState(): DemoState {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw) as Partial<DemoState>;
    const seed = createInitialDemoState();
    return {
      ...seed,
      ...parsed,
      people: parsed.people ? { ...seed.people, ...parsed.people } : seed.people,
    };
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoState): void {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function resetDemoStorageOnly(): DemoState {
  const fresh = createInitialDemoState();
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore
  }
  return fresh;
}

export function loadOfflineCachePref(): boolean {
  try {
    const raw = window.localStorage.getItem(CACHE_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveOfflineCachePref(enabled: boolean): void {
  try {
    window.localStorage.setItem(CACHE_PREF_KEY, String(enabled));
  } catch {
    // Ignore
  }
}
