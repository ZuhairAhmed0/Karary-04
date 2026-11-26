/**
 * Returns the default home route for a given user role.
 * @param {string} role
 * @returns {string}
 */
export function getHomeRouteForRole(role) {
  if (role === 'professor') return '/prof/home';
  if (role === 'admin') return '/admin/announcements';
  return '/courses';
}
