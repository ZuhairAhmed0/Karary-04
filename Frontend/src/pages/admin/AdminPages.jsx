import React, { useMemo } from 'react';
import { Chip } from '@mui/material';
import { AdminCrudPage } from '../../components/admin/AdminCrudPage';
import { useSettings } from '../../context/SettingsContext';
import { useFeatureT } from '../../i18n/features';
import { adminResources } from '../../services/featureApi';
import { COLLEGES, BATCHES, libraryCategories } from '../../services/featureMockData';

const collegeName = (id, locale) => {
  const c = COLLEGES.find((x) => x.id === id);
  return c ? (locale === 'ar' ? c.ar : c.en) : id ?? '—';
};
const collegeOptions = (locale) => COLLEGES.map((c) => ({ value: c.id, label: locale === 'ar' ? c.ar : c.en }));
const batchOptions = () => BATCHES.map((b) => ({ value: b, label: b }));
const validNumber = (msg) => (v) => (/^\d+$/.test(String(v)) ? '' : msg);

const announcementsConfig = (f, locale) => {
  const L = f.admin.labels;
  return {
    title: f.admin.navAnnouncements,
    subtitle: f.admin.announcementsSubtitle,
    addLabel: f.admin.newAnnouncement,
    createTitle: f.admin.newAnnouncement,
    editTitle: f.admin.editAnnouncement,
    resource: adminResources.announcements,
    searchKeys: ['title', 'titleEn', 'body'],
    columns: [
      { key: 'title', label: L.titleAr },
      {
        key: 'scope',
        label: L.target,
        render: (it) => {
          if (it.scope === 'all') return f.admin.scope.all;
          const name = locale === 'ar' ? it.collegeName : it.collegeNameEn;
          return it.scope === 'batch' ? `${name} — ${f.admin.scope.batch} ${it.batch}` : name;
        },
      },
      { key: 'important', label: f.admin.important, render: (it) => (it.important ? <Chip size="small" color="error" label={f.admin.important} /> : '—') },
      { key: 'createdAt', label: L.createdAt, render: (it) => new Date(it.createdAt).toLocaleDateString(locale === 'ar' ? 'ar' : 'en-US') },
    ],
    fields: [
      { key: 'title', label: L.titleAr, required: true },
      { key: 'titleEn', label: L.titleEn },
      { key: 'body', label: L.bodyAr, type: 'textarea', required: true },
      { key: 'bodyEn', label: L.bodyEn, type: 'textarea' },
      {
        key: 'scope',
        label: L.scope,
        type: 'select',
        default: 'all',
        half: true,
        options: () => [
          { value: 'all', label: f.admin.scope.all },
          { value: 'college', label: f.admin.scope.college },
          { value: 'batch', label: f.admin.scope.batch },
        ],
      },
      { key: 'collegeId', label: L.college, type: 'select', half: true, required: true, options: collegeOptions, showIf: (v) => v.scope !== 'all' },
      { key: 'batch', label: L.batch, type: 'select', half: true, required: true, options: batchOptions, showIf: (v) => v.scope === 'batch' },
      { key: 'important', label: L.important, type: 'boolean' },
    ],
  };
};

const peopleFields = (f, { jobTitle = false } = {}) => {
  const L = f.admin.labels;
  const statusOptions = () => [
    { value: 'active', label: f.admin.status.active },
    { value: 'suspended', label: f.admin.status.suspended },
  ];
  return [
    { key: 'id', label: L.id, required: true, createOnly: true, hint: ' ', validate: validNumber(f.admin.invalidId) },
    { key: 'fullName', label: L.fullName, required: true },
    ...(jobTitle ? [{ key: 'jobTitle', label: L.jobTitle }] : []),
    { key: 'email', label: L.email },
    { key: 'collegeId', label: L.college, type: 'select', required: true, half: true, options: collegeOptions },
    ...(jobTitle ? [] : [{ key: 'batch', label: L.batch, type: 'select', required: true, half: true, options: batchOptions }]),
    { key: 'status', label: L.status, type: 'select', default: 'active', half: true, options: statusOptions },
  ];
};

const studentsConfig = (f, locale) => ({
  title: f.admin.navStudents,
  subtitle: f.admin.studentsSubtitle,
  addLabel: f.admin.newStudent,
  createTitle: f.admin.newStudent,
  editTitle: f.admin.editStudent,
  resource: adminResources.students,
  searchKeys: ['id', 'fullName', 'email'],
  columns: [
    { key: 'id', label: f.admin.labels.id },
    { key: 'fullName', label: f.admin.labels.fullName },
    { key: 'collegeId', label: f.admin.labels.college, render: (it) => collegeName(it.collegeId, locale) },
    { key: 'batch', label: f.admin.labels.batch },
    { key: 'status', label: f.admin.labels.status, render: (it) => f.admin.status[it.status] ?? it.status },
  ],
  fields: peopleFields(f),
});

const professorsConfig = (f, locale) => ({
  title: f.admin.navProfessors,
  subtitle: f.admin.professorsSubtitle,
  addLabel: f.admin.newProfessor,
  createTitle: f.admin.newProfessor,
  editTitle: f.admin.editProfessor,
  resource: adminResources.professors,
  searchKeys: ['id', 'fullName', 'email'],
  columns: [
    { key: 'id', label: f.admin.labels.id },
    { key: 'fullName', label: f.admin.labels.fullName },
    { key: 'jobTitle', label: f.admin.labels.jobTitle },
    { key: 'collegeId', label: f.admin.labels.college, render: (it) => collegeName(it.collegeId, locale) },
    { key: 'status', label: f.admin.labels.status, render: (it) => f.admin.status[it.status] ?? it.status },
  ],
  fields: peopleFields(f, { jobTitle: true }),
});

const libraryConfig = (f, locale) => {
  const L = f.admin.labels;
  const catOptions = () => libraryCategories.filter((c) => c.key !== 'all').map((c) => ({ value: c.key, label: locale === 'ar' ? c.ar : c.en }));
  return {
    title: f.admin.navLibrary,
    subtitle: f.admin.librarySubtitle,
    addLabel: f.admin.newItem,
    createTitle: f.admin.newItem,
    editTitle: f.admin.editItem,
    resource: adminResources.library,
    searchKeys: ['title', 'titleAr', 'author'],
    columns: [
      { key: 'title', label: L.title },
      { key: 'author', label: L.author },
      { key: 'category', label: L.category, render: (it) => { const c = libraryCategories.find((x) => x.key === it.category); return c ? (locale === 'ar' ? c.ar : c.en) : it.category; } },
      { key: 'year', label: L.year },
      { key: 'format', label: L.format },
    ],
    fields: [
      { key: 'title', label: L.titleEn, required: true },
      { key: 'titleAr', label: L.titleAr },
      { key: 'author', label: L.author, required: true },
      { key: 'category', label: L.category, type: 'select', required: true, half: true, options: catOptions },
      { key: 'year', label: L.year, type: 'number', required: true, half: true },
      { key: 'language', label: L.language, type: 'select', default: 'en', half: true, options: () => [{ value: 'en', label: f.admin.languages.en }, { value: 'ar', label: f.admin.languages.ar }] },
      { key: 'format', label: L.format, type: 'select', default: 'PDF', half: true, options: () => ['PDF', 'DOCX', 'Video', 'Link'].map((x) => ({ value: x, label: x })) },
      { key: 'url', label: L.url, required: true },
    ],
  };
};

const useConfig = (builder) => {
  const { locale } = useSettings();
  const f = useFeatureT();
  return useMemo(() => builder(f, locale), [builder, f, locale]);
};

export const AdminAnnouncementsPage = () => <AdminCrudPage config={useConfig(announcementsConfig)} />;
export const AdminStudentsPage = () => <AdminCrudPage config={useConfig(studentsConfig)} />;
export const AdminProfessorsPage = () => <AdminCrudPage config={useConfig(professorsConfig)} />;
export const AdminLibraryPage = () => <AdminCrudPage config={useConfig(libraryConfig)} />;
