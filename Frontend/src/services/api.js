import axios from 'axios';
import { http } from './http';
import {
  addMockProfessorMaterial,
  submitMockAssignment,
  createMockAssignment,
  getMockAssignmentById,
  getMockCourseById,
  getMockCourses,
  getMockProfessorMaterials,
  getMockSubmissionById,
  getMockSubmissions,
  gradeMockSubmission,
  clearDemoSession,
  MOCK_CONFIG,
  mockLogin,
  setDemoSessionUser,
  shouldUseMock,
  mockProfessorClasses,
  mockProfessorProfile,
  mockSchedule,
  mockStudentProfile,
} from './mockData';
import {
  normalizeAssignment,
  normalizeCourse,
  normalizeProfessorClass,
  normalizeProfessorMaterial,
  normalizeScheduleItem,
  normalizeSubmission,
} from '../types/models';

const delay = (ms = 220) => new Promise((resolve) => window.setTimeout(resolve, ms));

function isNotFound(err) {
  return axios.isAxiosError(err) && err.response?.status === 404;
}

export function extractErrorMessage(err, fallback) {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.error ?? err.response?.data?.message;
    if (msg && typeof msg === 'string') return msg;
  }
  return fallback;
}

export const api = {
  // ── Auth ──────────────────────────────────────────────────────────────────
  async login(userId, password, opts = {}) {
    if (opts.demo || MOCK_CONFIG.enabled) {
      await delay(200);
      const res = mockLogin(userId, password);
      if (res.success && res.user) {
        setDemoSessionUser(res.user);
      }
      return res;
    }
    try {
      clearDemoSession();
      const res = await http.post('/api/auth/login', {
        userId: userId.trim(),
        password,
      });
      return res.data;
    } catch (err) {
      if (!err?.response && MOCK_CONFIG.isBypassCredentials(userId, password)) {
        const res = mockLogin(userId, password);
        if (res.success && res.user) {
          setDemoSessionUser(res.user);
        }
        return res;
      }
      throw err;
    }
  },

  async getSessionUser(config = {}) {
    if (shouldUseMock()) {
      return null;
    }
    const res = await http.get('/api/profile', config);
    return res.data ?? null;
  },

  async logout() {
    const wasDemo = shouldUseMock();
    clearDemoSession();
    if (wasDemo) return;
    try {
      await http.post('/api/auth/logout', {});
    } catch {
      // Best-effort cookie revocation
    }
  },

  // ── Profiles ──────────────────────────────────────────────────────────────
  async getStudentProfile(config = {}) {
    if (shouldUseMock()) {
      await delay(150);
      return mockStudentProfile;
    }
    try {
      const res = await http.get('/api/profile', config);
      return res.data ?? {};
    } catch (err) {
      if (isNotFound(err)) return {};
      throw err;
    }
  },

  async getProfessorProfile(config = {}) {
    if (shouldUseMock()) {
      await delay(150);
      return mockProfessorProfile;
    }
    try {
      const res = await http.get('/api/profile', config);
      return res.data ?? {};
    } catch (err) {
      if (isNotFound(err)) return {};
      throw err;
    }
  },

  // ── Student Courses & Assignments ─────────────────────────────────────────
  async getCourses(config = {}) {
    if (shouldUseMock()) {
      await delay(220);
      return getMockCourses();
    }
    let data;
    try {
      const res = await http.get('/api/courses', config);
      data = res.data;
    } catch (err) {
      if (isNotFound(err)) {
        const res = await http.get('/api/course', config);
        data = res.data;
      } else {
        throw err;
      }
    }
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.courses)
        ? data.courses
        : [];
    return list
      .filter((item) => Boolean(item && typeof item === 'object'))
      .map(normalizeCourse);
  },

  async getCourseDetails(id, config = {}) {
    if (shouldUseMock()) {
      await delay(200);
      return getMockCourseById(id);
    }
    let data;
    try {
      const res = await http.get(`/api/courses/${encodeURIComponent(id)}`, config);
      data = res.data;
    } catch (err) {
      if (isNotFound(err)) {
        try {
          const res = await http.get(`/api/course/${encodeURIComponent(id)}`, config);
          data = res.data;
        } catch (err2) {
          if (isNotFound(err2)) {
            const all = await this.getCourses(config);
            return (
              all.find((c) => c.id === id || c.code.toLowerCase() === id.toLowerCase()) ??
              null
            );
          }
          throw err2;
        }
      } else {
        throw err;
      }
    }
    if (data && typeof data === 'object') {
      return normalizeCourse(data);
    }
    return null;
  },

  async getAssignmentDetails(id, config = {}) {
    if (shouldUseMock()) {
      await delay(180);
      return getMockAssignmentById(id);
    }
    try {
      const res = await http.get(`/api/assignment/${encodeURIComponent(id)}`, config);
      if (res.data && typeof res.data === 'object') {
        return normalizeAssignment(res.data);
      }
    } catch (err) {
      if (!isNotFound(err)) throw err;
    }
    const courses = await this.getCourses(config);
    for (const c of courses) {
      const found = c.assignments.find((a) => a.id === id);
      if (found) return found;
      try {
        const detail = await this.getCourseDetails(c.id, config);
        const match = detail?.assignments.find((a) => a.id === id);
        if (match) return match;
      } catch {
        // Ignore individual course fetch failure during fallback scan
      }
    }
    return null;
  },

  // ── Schedule ──────────────────────────────────────────────────────────────
  async getSchedule(config = {}) {
    if (shouldUseMock()) {
      await delay(200);
      return mockSchedule;
    }
    let data;
    try {
      const res = await http.get('/api/course/schedule', config);
      data = res.data;
    } catch (err) {
      if (isNotFound(err)) {
        try {
          const res = await http.get('/api/schedule', config);
          data = res.data;
        } catch (err2) {
          if (isNotFound(err2)) return [];
          throw err2;
        }
      } else {
        throw err;
      }
    }
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.schedule)
        ? data.schedule
        : [];
    return list
      .filter((item) => Boolean(item && typeof item === 'object'))
      .map(normalizeScheduleItem);
  },

  // ── Professor Endpoints ───────────────────────────────────────────────────
  async getProfessorClasses(config = {}) {
    if (shouldUseMock()) {
      await delay(220);
      return mockProfessorClasses;
    }
    let data;
    try {
      const res = await http.get('/api/professor/classes', config);
      data = res.data;
    } catch (err) {
      if (isNotFound(err)) {
        const res = await http.get('/api/courses', config);
        data = res.data;
      } else {
        throw err;
      }
    }
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.classes)
        ? data.classes
        : Array.isArray(data?.courses)
          ? data.courses
          : [];
    return list
      .filter((item) => Boolean(item && typeof item === 'object'))
      .map(normalizeProfessorClass);
  },

  async getProfessorMaterials(classCode, config = {}) {
    if (shouldUseMock()) {
      await delay(180);
      return getMockProfessorMaterials(classCode);
    }
    try {
      const res = await http.get(
        `/api/professor/classes/${encodeURIComponent(classCode)}/materials`,
        config,
      );
      const data = res.data;
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.materials)
          ? data.materials
          : [];
      return list
        .filter((item) => Boolean(item && typeof item === 'object'))
        .map((m, idx) => normalizeProfessorMaterial(m, idx));
    } catch (err) {
      if (isNotFound(err)) return [];
      throw err;
    }
  },

  async uploadCourseMaterial(params) {
    if (shouldUseMock()) {
      params.onProgress?.(25);
      await delay(180);
      params.onProgress?.(65);
      await delay(180);
      params.onProgress?.(100);
      addMockProfessorMaterial(params);
      return;
    }
    const ext = params.file.name.split('.').pop()?.toLowerCase() || 'pdf';
    const initRes = await http.post('/api/course/material/initiate', {
      courseId: params.courseId,
      title: params.title,
      category: params.category,
      fileName: params.file.name,
      fileType: ext,
      fileSize: params.file.size,
    });
    const { materialId, uploadUrl } = initRes.data;
    if (uploadUrl) {
      await axios.put(uploadUrl, params.file, {
        withCredentials: false,
        headers: {
          'Content-Type': params.file.type || 'application/octet-stream',
        },
        onUploadProgress: (evt) => {
          if (evt.total && params.onProgress) {
            params.onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
    }
    await http.post('/api/course/material/confirm', { materialId });
  },

  async createAssignment(payload) {
    if (shouldUseMock()) {
      await delay(200);
      createMockAssignment(payload);
      return;
    }
    await http.post('/api/course/assignment', {
      courseId: payload.courseId,
      assignmentName: payload.assignmentName,
      description: payload.description,
      deadline: payload.deadline,
      credits: payload.credits ?? 1,
    });
  },

  async getProfessorSubmissions(config = {}) {
    if (shouldUseMock()) {
      await delay(200);
      return getMockSubmissions();
    }
    try {
      const res = await http.get('/api/professor/submissions', config);
      const data = res.data;
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.submissions)
          ? data.submissions
          : [];
      return list
        .filter((item) => Boolean(item && typeof item === 'object'))
        .map(normalizeSubmission);
    } catch (err) {
      if (isNotFound(err)) return [];
      throw err;
    }
  },

  async getProfessorSubmissionDetails(id, config = {}) {
    if (shouldUseMock()) {
      await delay(180);
      return getMockSubmissionById(id);
    }
    try {
      const res = await http.get(
        `/api/professor/submissions/${encodeURIComponent(id)}`,
        config,
      );
      if (res.data && typeof res.data === 'object') {
        return normalizeSubmission(res.data);
      }
      return null;
    } catch (err) {
      if (isNotFound(err)) return null;
      throw err;
    }
  },

  async gradeSubmission(id, grade, feedback) {
    if (shouldUseMock()) {
      await delay(200);
      gradeMockSubmission(id, grade, feedback);
      return;
    }
    await http.post(`/api/professor/submissions/${encodeURIComponent(id)}/grade`, {
      grade,
      feedback,
    });
  },

  async downloadCourseMaterial(courseId, material) {
    const ext = (material?.format || 'pdf').toLowerCase();
    const safeTitle = (material?.title || material?.id || 'material').replace(/[\\/:*?"<>|]+/g, '_');
    const fallbackName = safeTitle.toLowerCase().endsWith(`.${ext}`) ? safeTitle : `${safeTitle}.${ext}`;

    const triggerBlobDownload = (blob, filename) => {
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    };

    if (shouldUseMock()) {
      await delay(200);
      const content = `${material?.title || 'Course Material'}\nCourse: ${courseId}\nCategory: ${material?.type || ''}\nFormat: ${ext.toUpperCase()}\n`;
      triggerBlobDownload(new Blob([content], { type: 'text/plain;charset=utf-8' }), `${safeTitle}.txt`);
      return;
    }

    const endpoint = `/api/courses/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(material.id)}/download`;
    const res = await http.get(endpoint, { responseType: 'blob' });
    const disposition = res.headers?.['content-disposition'] || '';
    let filename = fallbackName;
    const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const asciiMatch = disposition.match(/filename="?([^";]+)"?/i);
    if (utf8Match?.[1]) {
      try {
        filename = decodeURIComponent(utf8Match[1]);
      } catch {
        filename = utf8Match[1];
      }
    } else if (asciiMatch?.[1]) {
      filename = asciiMatch[1];
    }

    triggerBlobDownload(res.data, filename);
  },

  async submitAssignment(assignmentId, { file, notes, onProgress }) {
    if (shouldUseMock()) {
      onProgress?.(35);
      await delay(200);
      onProgress?.(85);
      await delay(150);
      onProgress?.(100);
      return submitMockAssignment(assignmentId, { file, notes });
    }
    const formData = new FormData();
    formData.append('file', file);
    if (notes && notes.trim()) {
      formData.append('notes', notes.trim());
    }
    const res = await http.post(
      `/api/assignment/${encodeURIComponent(assignmentId)}/submit`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total && onProgress) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      },
    );
    return res.data;
  },
};
