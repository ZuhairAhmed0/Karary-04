// Offline demo data for the Library and Announcements features.
// Used automatically when the server is unreachable, or when VITE_USE_MOCK=true.

export const MOCK_STUDENT_SCOPE = { collegeId: 'CSIT', batch: '28' };

export const libraryCategories = [
  { key: 'all', ar: 'الكل', en: 'All' },
  { key: 'books', ar: 'كتب', en: 'Books' },
  { key: 'exams', ar: 'امتحانات سابقة', en: 'Past exams' },
  { key: 'research', ar: 'أبحاث', en: 'Research' },
  { key: 'videos', ar: 'فيديوهات', en: 'Videos' },
  { key: 'references', ar: 'مراجع', en: 'References' },
];

const libraryState = [
  { id: 'lib_001', category: 'books', title: 'Introduction to Algorithms', author: 'Thomas H. Cormen et al.', year: 2022, language: 'en', format: 'PDF', url: 'https://example.com/library/algorithms.pdf' },
  { id: 'lib_002', category: 'books', title: 'أساسيات قواعد البيانات', author: 'د. محمد الأمين', year: 2020, language: 'ar', format: 'PDF', url: 'https://example.com/library/db-basics.pdf' },
  { id: 'lib_003', category: 'books', title: 'Operating System Concepts', author: 'Silberschatz, Galvin, Gagne', year: 2018, language: 'en', format: 'PDF', url: 'https://example.com/library/os-concepts.pdf' },
  { id: 'lib_004', category: 'exams', title: 'Operating Systems — Final Exam', titleAr: 'أنظمة التشغيل — امتحان نهائي', author: 'Department of CS', year: 2024, language: 'en', format: 'PDF', url: 'https://example.com/library/os-final-2024.pdf' },
  { id: 'lib_005', category: 'exams', title: 'Computer Networks — Midterm', titleAr: 'شبكات الحاسوب — امتحان منتصف الفصل', author: 'Department of CS', year: 2025, language: 'en', format: 'PDF', url: 'https://example.com/library/net-mid-2025.pdf' },
  { id: 'lib_006', category: 'research', title: 'Transformers for Low-Resource Arabic NLP', author: 'NLP Research Group', year: 2024, language: 'en', format: 'PDF', url: 'https://example.com/library/arabic-nlp.pdf' },
  { id: 'lib_007', category: 'research', title: 'Data Structures in Practice', titleAr: 'هياكل البيانات عملياً', author: 'Research Group', year: 2023, language: 'en', format: 'PDF', url: 'https://example.com/library/ds-practice.pdf' },
  { id: 'lib_008', category: 'videos', title: 'SQL Joins Explained', titleAr: 'شرح أنواع الـ JOIN في SQL', author: 'Video series', year: 2024, language: 'en', format: 'Video', url: 'https://example.com/library/sql-joins' },
  { id: 'lib_009', category: 'references', title: 'MDN Web Docs — JavaScript', titleAr: 'توثيق MDN لجافاسكريبت', author: 'Mozilla', year: 2025, language: 'en', format: 'Link', url: 'https://developer.mozilla.org/' },
  { id: 'lib_010', category: 'references', title: 'دليل الكتابة الأكاديمية', author: 'مركز الكتابة', year: 2021, language: 'ar', format: 'PDF', url: 'https://example.com/library/academic-writing.pdf' },
];

export function getMockLibraryItems({ category = 'all', q = '' } = {}) {
  const query = q.trim().toLowerCase();
  return libraryState.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!query) return true;
    return [item.title, item.titleAr, item.author].some((v) => v && v.toLowerCase().includes(query));
  });
}

export function getMockLibraryItemById(id) {
  return libraryState.find((i) => i.id === id) ?? null;
}

const daysAgoIso = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

// ─── Announcements ───────────────────────────────────────────────────────────
// scope: 'all' = university-wide, 'college' = one faculty, 'batch' = one batch in a faculty

const announcementsState = [
  { id: 'ann_1', scope: 'all', important: true, title: 'نشر جدول الامتحانات النهائية', body: 'تم نشر جدول الامتحانات النهائية للفصل الحالي على البوابة. يرجى مراجعة الجدول قبل موعد الامتحانات بأسبوع.', titleEn: 'Final exam schedule published', bodyEn: 'The final exam schedule for this semester is now available on the portal. Please review it at least one week before exams.', createdAt: daysAgoIso(1) + 'T09:00:00Z', author: 'Registrar Office' },
  { id: 'ann_2', scope: 'all', important: false, title: 'افتتاح المكتبة العامة الجديدة', body: 'أصبحت المكتبة العامة متاحة لجميع الطلاب عبر البوابة، وتحتوي على كتب ومراجع وامتحانات سابقة.', titleEn: 'New public library now open', bodyEn: 'The public library is now available to all students through the portal, with books, references and past exams.', createdAt: daysAgoIso(3) + 'T10:30:00Z', author: 'University Library' },
  { id: 'ann_3', scope: 'college', collegeId: 'CSIT', collegeName: 'كلية علوم الحاسوب وتقانة المعلومات', collegeNameEn: 'Faculty of Computer Science & IT', important: true, title: 'ورشة تدريبية حول الذكاء الاصطناعي', body: 'تقيم الكلية ورشة تدريبية حول تطبيقات الذكاء الاصطناعي يوم الخميس في القاعة الكبرى. التسجيل مفتوح لجميع طلاب الكلية.', titleEn: 'AI training workshop', bodyEn: 'The faculty hosts an AI applications workshop on Thursday in the main hall. Registration is open to all faculty students.', createdAt: daysAgoIso(2) + 'T12:00:00Z', author: 'CSIT Faculty' },
  { id: 'ann_4', scope: 'batch', collegeId: 'CSIT', batch: '28', collegeName: 'كلية علوم الحاسوب وتقانة المعلومات', collegeNameEn: 'Faculty of Computer Science & IT', important: false, title: 'اجتماع الدفعة 28 للمشروع الجامعي', body: 'يُعقد اجتماع لطلاب الدفعة 28 لمناقشة مواعيد تسليم مشاريع التخرج يوم السبت الساعة 11 صباحاً.', titleEn: 'Batch 28 project meeting', bodyEn: 'Batch 28 students are invited to a meeting on Saturday at 11 AM to discuss graduation project deadlines.', createdAt: daysAgoIso(0) + 'T08:15:00Z', author: 'Student Affairs' },
  { id: 'ann_5', scope: 'college', collegeId: 'ENG', collegeName: 'كلية الهندسة', collegeNameEn: 'Faculty of Engineering', important: false, title: 'تحديث مواعيد المعامل الهندسية', body: 'تم تعديل مواعيد معامل الهندسة الكهربائية للأسبوع القادم.', titleEn: 'Engineering lab schedule update', bodyEn: 'Electrical engineering lab times have changed for next week.', createdAt: daysAgoIso(4) + 'T07:45:00Z', author: 'Engineering Faculty' },
  { id: 'ann_6', scope: 'batch', collegeId: 'CSIT', batch: '27', collegeName: 'كلية علوم الحاسوب وتقانة المعلومات', collegeNameEn: 'Faculty of Computer Science & IT', important: false, title: 'موعد استلام شهادات الدفعة 27', body: 'يمكن استلام الشهادات من مكتب شؤون الطلاب ابتداءً من الأحد القادم.', titleEn: 'Batch 27 certificate pickup', bodyEn: 'Certificates can be collected from the student affairs office starting next Sunday.', createdAt: daysAgoIso(5) + 'T11:00:00Z', author: 'Student Affairs' },
];

export function getMockAnnouncementsForStudent() {
  return announcementsState
    .filter((a) => {
      if (a.scope === 'all') return true;
      if (a.scope === 'college') return a.collegeId === MOCK_STUDENT_SCOPE.collegeId;
      if (a.scope === 'batch') return a.collegeId === MOCK_STUDENT_SCOPE.collegeId && a.batch === MOCK_STUDENT_SCOPE.batch;
      return false;
    })
    .sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
}

// ─── Admin data (in-memory; resets on page reload) ───────────────────────────

export const COLLEGES = [
  { id: 'CSIT', ar: 'كلية علوم الحاسوب وتقانة المعلومات', en: 'Faculty of Computer Science & IT' },
  { id: 'ENG', ar: 'كلية الهندسة', en: 'Faculty of Engineering' },
  { id: 'MED', ar: 'كلية الطب', en: 'Faculty of Medicine' },
];

export const BATCHES = ['25', '26', '27', '28'];

const studentsState = [
  { id: '1111', fullName: 'أحمد محمد عثمان', email: 'ahmed.mohamed@karary.edu.sd', collegeId: 'CSIT', batch: '28', status: 'active' },
  { id: '1112', fullName: 'مريم عبد الرحمن', email: 'mariam.abdelrahman@karary.edu.sd', collegeId: 'CSIT', batch: '28', status: 'active' },
  { id: '1113', fullName: 'يوسف إبراهيم', email: 'yousef.ibrahim@karary.edu.sd', collegeId: 'CSIT', batch: '27', status: 'active' },
  { id: '1114', fullName: 'سارة الطيب', email: 'sara.eltayeb@karary.edu.sd', collegeId: 'ENG', batch: '26', status: 'suspended' },
  { id: '1115', fullName: 'عمر خالد', email: 'omar.khalid@karary.edu.sd', collegeId: 'MED', batch: '25', status: 'active' },
];

const professorsState = [
  { id: '2222', fullName: 'أ.د. طارق حسن عثمان', jobTitle: 'أستاذ دكتور', collegeId: 'CSIT', email: 'tarig.hassan@karary.edu.sd', status: 'active' },
  { id: '2223', fullName: 'د. هدى الأمين', jobTitle: 'دكتورة', collegeId: 'CSIT', email: 'huda.alamin@karary.edu.sd', status: 'active' },
  { id: '2224', fullName: 'م. كمال يوسف', jobTitle: 'محاضر', collegeId: 'ENG', email: 'kamal.yousef@karary.edu.sd', status: 'active' },
];

const coded = (code) => Object.assign(new Error(code), { code });

function makeMockCrud(state, prefix, prepare = (d) => d) {
  return {
    list: () =>
      state
        .map((x) => ({ ...x }))
        .sort((x, y) => String(y.createdAt ?? '').localeCompare(String(x.createdAt ?? ''))),
    create: (data) => {
      if (data.id && state.some((x) => x.id === data.id)) throw coded('DUPLICATE_ID');
      const item = { id: data.id || `${prefix}${Date.now()}`, ...prepare(data, null) };
      state.push(item);
      return { ...item };
    },
    update: (id, data) => {
      const i = state.findIndex((x) => x.id === id);
      if (i < 0) throw coded('NOT_FOUND');
      state[i] = { ...state[i], ...prepare(data, state[i]) };
      return { ...state[i] };
    },
    remove: (id) => {
      const i = state.findIndex((x) => x.id === id);
      if (i < 0) throw coded('NOT_FOUND');
      state.splice(i, 1);
      return { success: true };
    },
  };
}

const collegeOf = (id) => COLLEGES.find((c) => c.id === id);

export const adminMock = {
  announcements: makeMockCrud(announcementsState, 'ann_', (d, existing) => {
    const scope = d.scope || 'all';
    const college = collegeOf(d.collegeId);
    return {
      title: d.title,
      titleEn: d.titleEn || d.title,
      body: d.body,
      bodyEn: d.bodyEn || d.body,
      scope,
      collegeId: scope === 'all' ? null : d.collegeId,
      collegeName: scope === 'all' ? null : college?.ar ?? null,
      collegeNameEn: scope === 'all' ? null : college?.en ?? null,
      batch: scope === 'batch' ? d.batch : null,
      important: !!d.important,
      author: existing?.author ?? 'Administration',
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
  }),
  students: makeMockCrud(studentsState, 'stu_', (d) => ({
    fullName: d.fullName,
    email: d.email ?? '',
    collegeId: d.collegeId,
    batch: d.batch,
    status: d.status || 'active',
  })),
  professors: makeMockCrud(professorsState, 'prof_', (d) => ({
    fullName: d.fullName,
    jobTitle: d.jobTitle ?? '',
    collegeId: d.collegeId,
    email: d.email ?? '',
    status: d.status || 'active',
  })),
  library: makeMockCrud(libraryState, 'lib_', (d) => ({
    title: d.title,
    titleAr: d.titleAr || '',
    author: d.author ?? '',
    year: Number(d.year) || 0,
    language: d.language || 'en',
    format: d.format || 'PDF',
    category: d.category || 'books',
    url: d.url ?? '',
  })),
};
