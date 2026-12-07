import { setState, getState } from './state.js';

const routes = [];

/**
 * Register a route pattern (e.g. '#/rooms/:id')
 * @param {string} pattern
 * @param {Function} handler
 */
export function registerRoute(pattern, handler) {
  const paramNames = [];
  const regexStr = pattern
    .replace(/:[^/]+/g, (match) => {
      paramNames.push(match.slice(1));
      return '([^/]+)';
    })
    .replace(/\//g, '\\/');
  routes.push({
    pattern,
    regex: new RegExp(`^${regexStr}$`),
    paramNames,
    handler
  });
}

/**
 * Navigate to a hash route
 * @param {string} hash
 */
export function navigate(hash) {
  if (window.location.hash !== hash) {
    window.location.hash = hash;
  } else {
    handleRouteChange();
  }
}

/**
 * Match current hash and execute route handler
 */
export async function handleRouteChange() {
  let hash = window.location.hash || '#/dashboard';
  const { onboardingDone } = getState();

  if (!onboardingDone && hash !== '#/onboarding') {
    hash = '#/onboarding';
    window.location.hash = hash;
    return;
  }

  for (const route of routes) {
    const match = hash.match(route.regex);
    if (match) {
      const params = {};
      route.paramNames.forEach((name, idx) => {
        params[name] = decodeURIComponent(match[idx + 1]);
      });
      setState({ currentRoute: hash, routeParams: params });
      try {
        await route.handler(params);
      } catch (err) {
        console.error('Route handler error:', err);
      }
      if (typeof window.lucide !== 'undefined') {
        window.lucide.createIcons();
      }
      return;
    }
  }

  // Fallback to dashboard
  navigate('#/dashboard');
}

export function initRouter() {
  window.addEventListener('hashchange', handleRouteChange);
  handleRouteChange();
}
