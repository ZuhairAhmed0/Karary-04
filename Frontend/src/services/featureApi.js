import { http, isAbortError } from './http';
import { shouldUseMock } from './mockData';
import {
  adminMock,
  getMockAnnouncementsForStudent,
  getMockLibraryItems,
} from './featureMockData';

const delay = (ms = 220) => new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * Calls the real endpoint. If the server is unreachable (no HTTP response at all)
 * or mock mode is forced, it falls back to offline demo data so the UI stays usable.
 * Real server errors (4xx/5xx) are still thrown so the UI can show them.
 */
async function withMockFallback(realCall, mockCall) {
  if (shouldUseMock()) {
    await delay();
    return mockCall();
  }
  try {
    return await realCall();
  } catch (err) {
    if (isAbortError(err) || (err && err.response)) throw err;
    await delay();
    return mockCall();
  }
}

export function pickLocalized(item, key, locale) {
  if (locale === 'ar') return item[`${key}Ar`] ?? item[key];
  return item[`${key}En`] ?? item[key];
}

export const featureApi = {
  // GET /api/library?category=&q=
  getLibraryItems({ category = 'all', query = '', signal } = {}) {
    return withMockFallback(
      async () => {
        const res = await http.get('/api/library', { params: { category, q: query }, signal });
        return Array.isArray(res.data?.items) ? res.data.items : [];
      },
      () => getMockLibraryItems({ category, q: query }),
    );
  },

  // GET /api/announcements  (server filters by the student's college and batch)
  getAnnouncements(config = {}) {
    return withMockFallback(
      async () => {
        const res = await http.get('/api/announcements', config);
        return Array.isArray(res.data?.announcements) ? res.data.announcements : [];
      },
      () => getMockAnnouncementsForStudent(),
    );
  },
};

// ─── Admin resources: list / create / update / remove ───────────────────────
// Server endpoints are documented in README. Mock mode and offline fallback use adminMock.

function makeAdminResource(basePath, listKey, mock) {
  return {
    list: (config = {}) =>
      withMockFallback(
        async () => {
          const res = await http.get(basePath, config);
          return Array.isArray(res.data?.[listKey]) ? res.data[listKey] : [];
        },
        () => mock.list(),
      ),
    create: (data) =>
      withMockFallback(async () => (await http.post(basePath, data)).data, () => mock.create(data)),
    update: (id, data) =>
      withMockFallback(
        async () => (await http.put(`${basePath}/${encodeURIComponent(id)}`, data)).data,
        () => mock.update(id, data),
      ),
    remove: (id) =>
      withMockFallback(
        async () => (await http.delete(`${basePath}/${encodeURIComponent(id)}`)).data,
        () => mock.remove(id),
      ),
  };
}

export const adminResources = {
  announcements: makeAdminResource('/api/admin/announcements', 'announcements', adminMock.announcements),
  students: makeAdminResource('/api/admin/students', 'students', adminMock.students),
  professors: makeAdminResource('/api/admin/professors', 'professors', adminMock.professors),
  library: makeAdminResource('/api/admin/library', 'items', adminMock.library),
};
