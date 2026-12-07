import { APP_CONFIG } from './config.js';

const listeners = new Set();

const state = {
  currentRoute: '#/dashboard',
  routeParams: {},
  theme: localStorage.getItem(APP_CONFIG.storageKeys.theme) || 'light',
  onboardingDone: localStorage.getItem(APP_CONFIG.storageKeys.onboardingDone) === 'true',
  searchQuery: '',
  home: null
};

export function getState() {
  return { ...state };
}

export function setState(partial) {
  Object.assign(state, partial);
  listeners.forEach((fn) => {
    try {
      fn(getState());
    } catch (err) {
      console.error('State listener error:', err);
    }
  });
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setTheme(theme) {
  const validTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', validTheme);
  localStorage.setItem(APP_CONFIG.storageKeys.theme, validTheme);
  setState({ theme: validTheme });
}

export function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

export function completeOnboarding() {
  localStorage.setItem(APP_CONFIG.storageKeys.onboardingDone, 'true');
  setState({ onboardingDone: true });
}
