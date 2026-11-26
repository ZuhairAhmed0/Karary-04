// ─── Normalizer Helpers ──────────────────────────────────────────────────────
function formatBytes(val) {
    if (typeof val === 'string' && val.trim().length > 0)
        return val.trim();
    if (typeof val === 'number' && !Number.isNaN(val)) {
        if (val >= 1024 * 1024)
            return `${(val / (1024 * 1024)).toFixed(1)} MB`;
        if (val >= 1024)
            return `${(val / 1024).toFixed(1)} KB`;
        return `${val} B`;
    }
    return '';
}
function formatDateString(raw) {
    if (!raw)
        return '';
    const str = String(raw).trim();
    if (!str)
        return '';
    if (/^\d{4}-\d{2}-\d{2}/.test(str))
        return str.slice(0, 10);
    const dt = new Date(str);
    if (!Number.isNaN(dt.getTime())) {
        return dt.toISOString().slice(0, 10);
    }
    return str;
}
function parseColor(raw, fallback = '#0D8140') {
    if (typeof raw === 'string' && raw.startsWith('#'))
        return raw;
    if (typeof raw === 'number') {
        const hex = (raw & 0xffffff).toString(16).padStart(6, '0');
        return `#${hex}`;
    }
    return fallback;
}
export function normalizeAssignment(raw) {
    const priorityRaw = String(raw.priority ?? 'medium').toLowerCase();
    const priority = priorityRaw === 'high' ? 'high' : priorityRaw === 'low' ? 'low' : 'medium';
    const statusRaw = String(raw.status ?? 'inProgress');
    const status = statusRaw === 'completed'
        ? 'completed'
        : statusRaw === 'urgent'
            ? 'urgent'
            : 'inProgress';
    const checklistRaw = Array.isArray(raw.checklist) ? raw.checklist : [];
    const attachmentsRaw = Array.isArray(raw.attachments) ? raw.attachments : [];
    return {
        id: String(raw.id ?? ''),
        title: String(raw.assignmentName ?? raw.title ?? ''),
        deadline: formatDateString(raw.deadline),
        priority,
        color: parseColor(raw.color, '#0D8140'),
        description: String(raw.description ?? ''),
        checklist: checklistRaw
            .filter((c) => Boolean(c && typeof c === 'object'))
            .map((c, idx) => ({
            id: String(c.id ?? `chk_${idx}`),
            text: String(c.text ?? ''),
            completed: Boolean(c.completed),
        })),
        attachments: attachmentsRaw
            .filter((a) => Boolean(a && typeof a === 'object'))
            .map((a) => ({
            name: String(a.name ?? ''),
            size: formatBytes(a.size),
            url: a.url ? String(a.url) : undefined,
        })),
        daysLeft: raw.daysLeft ? String(raw.daysLeft) : undefined,
        progress: typeof raw.progress === 'number' ? raw.progress : undefined,
        tip: raw.tip ? String(raw.tip) : undefined,
        status,
        course: String(raw.courseId ?? raw.course ?? ''),
        isProject: Boolean(raw.isProject),
        mySubmission: raw.mySubmission && typeof raw.mySubmission === 'object'
            ? {
                id: String(raw.mySubmission.id ?? ''),
                fileName: String(raw.mySubmission.fileName ?? ''),
                fileSize: String(raw.mySubmission.fileSize ?? ''),
                fileUrl: raw.mySubmission.fileUrl ? String(raw.mySubmission.fileUrl) : undefined,
                notes: String(raw.mySubmission.notes ?? ''),
                isGraded: Boolean(raw.mySubmission.isGraded),
                grade: String(raw.mySubmission.grade ?? ''),
                feedback: String(raw.mySubmission.feedback ?? ''),
                maxScore: String(raw.mySubmission.maxScore ?? '100'),
                submittedAt: String(raw.mySubmission.submittedAt ?? ''),
            }
            : null,
    };
}
export function normalizeMaterial(raw, idx) {
    if (typeof raw === 'string') {
        const clean = raw.trim();
        const lower = clean.toLowerCase();
        const format = lower.endsWith('.docx')
            ? 'DOCX'
            : lower.endsWith('.zip')
                ? 'ZIP'
                : lower.endsWith('.pptx')
                    ? 'PPTX'
                    : 'PDF';
        const type = lower.includes('lab')
            ? 'Lab Manual'
            : lower.includes('syllabus')
                ? 'Syllabus'
                : 'Lecture Slides';
        return {
            id: `mat_${idx}`,
            title: clean.replace(/\.[a-zA-Z0-9]+$/, ''),
            type,
            size: `${(idx * 0.7 + 1.5).toFixed(1)} MB`,
            date: `Week ${idx + 1}`,
            format,
        };
    }
    let format = String(raw.format ?? '').trim().toUpperCase();
    if (!format) {
        const fileType = String(raw.fileType ?? '').toUpperCase();
        const fileName = String(raw.fileName ?? '').toLowerCase();
        if (fileName.endsWith('.pdf') || fileType.includes('PDF'))
            format = 'PDF';
        else if (fileName.endsWith('.docx') || fileType.includes('DOC'))
            format = 'DOCX';
        else if (fileName.endsWith('.zip') || fileType.includes('ZIP'))
            format = 'ZIP';
        else if (fileName.endsWith('.pptx') || fileType.includes('PPT'))
            format = 'PPTX';
        else
            format = fileType || 'PDF';
    }
    const size = formatBytes(raw.size ?? raw.fileSize) || '—';
    const date = formatDateString(raw.date ?? raw.createdAt) || `Week ${idx + 1}`;
    return {
        id: String(raw.id ?? `mat_${idx}`),
        title: String(raw.title ?? raw.fileName ?? `Material ${idx + 1}`),
        type: String(raw.type ?? 'Lecture Slides'),
        size,
        date,
        format,
        helpsWith: String(raw.helpsWith ?? raw.description ?? ''),
        helpsWithAr: raw.helpsWithAr ? String(raw.helpsWithAr) : undefined,
        fileUrl: raw.fileUrl ? String(raw.fileUrl) : undefined,
    };
}
export function normalizeCourse(raw) {
    const courseMap = raw.course && typeof raw.course === 'object'
        ? raw.course
        : raw;
    const sched = (courseMap.schedule ?? raw.schedule);
    const rawMaterials = raw.materials ?? courseMap.materials;
    const materials = Array.isArray(rawMaterials)
        ? rawMaterials.map((m, idx) => normalizeMaterial(m, idx))
        : [];
    const rawAssignments = raw.assignments ?? courseMap.assignments;
    const assignments = Array.isArray(rawAssignments)
        ? rawAssignments
            .filter((a) => Boolean(a && typeof a === 'object'))
            .map(normalizeAssignment)
        : [];
    const rawHelping = raw.helpingResources ?? courseMap.helpingResources;
    const helpingResources = Array.isArray(rawHelping)
        ? rawHelping
            .filter((h) => Boolean(h && typeof h === 'object'))
            .map((h, idx) => ({
            id: String(h.id ?? `hr_${idx}`),
            title: String(h.title ?? ''),
            titleAr: h.titleAr ? String(h.titleAr) : undefined,
            type: String(h.type ?? 'web'),
            url: String(h.url ?? ''),
            provider: String(h.provider ?? ''),
            providerAr: h.providerAr ? String(h.providerAr) : undefined,
            durationOrMeta: h.durationOrMeta ? String(h.durationOrMeta) : undefined,
            durationOrMetaAr: h.durationOrMetaAr ? String(h.durationOrMetaAr) : undefined,
            helpsWith: h.helpsWith ? String(h.helpsWith) : undefined,
            helpsWithAr: h.helpsWithAr ? String(h.helpsWithAr) : undefined,
        }))
        : [];
    return {
        id: String(courseMap.id ?? raw.id ?? ''),
        code: String(courseMap.courseCode ?? courseMap.code ?? raw.courseCode ?? raw.code ?? ''),
        title: String(courseMap.courseName ?? courseMap.title ?? raw.courseName ?? raw.title ?? ''),
        professor: String(courseMap.byProfessor ?? courseMap.professor ?? raw.byProfessor ?? raw.professor ?? ''),
        credits: Number(courseMap.courseCredits ?? courseMap.credits ?? raw.courseCredits ?? raw.credits ?? 0),
        type: String(courseMap.type ?? raw.type ?? 'Core'),
        grade: courseMap.grade ? String(courseMap.grade) : undefined,
        status: String(courseMap.status ?? raw.status ?? 'In Progress'),
        accentColor: parseColor(courseMap.accentColor ?? raw.accentColor, '#0D8140'),
        progress: typeof courseMap.progress === 'number' ? courseMap.progress : 0.5,
        hasPendingTasks: Boolean(courseMap.hasPendingTasks ?? raw.hasPendingTasks),
        semester: String(courseMap.semester ?? raw.semester ?? 'CURRENT SEMESTER'),
        description: String(courseMap.description ??
            courseMap.discrption ??
            raw.description ??
            raw.discrption ??
            ''),
        scheduleTime: sched?.time ? String(sched.time) : undefined,
        scheduleHall: sched?.hall ? String(sched.hall) : undefined,
        scheduleDayOfWeek: typeof sched?.dayOfWeek === 'number' ? sched.dayOfWeek : undefined,
        schedulePeriod: typeof sched?.period === 'number' ? sched.period : undefined,
        materials,
        helpingResources,
        assignments,
    };
}
export function normalizeScheduleItem(raw) {
    return {
        id: String(raw.id ?? ''),
        time: String(raw.time ?? ''),
        title: String(raw.title ?? ''),
        location: String(raw.location ?? raw.hall ?? ''),
        instructor: String(raw.instructor ?? ''),
        status: String(raw.status ?? 'future'),
        timeLeft: raw.timeLeft ? String(raw.timeLeft) : undefined,
        courseCode: raw.courseCode ? String(raw.courseCode) : undefined,
        dayOfWeek: typeof raw.dayOfWeek === 'number' ? raw.dayOfWeek : undefined,
        period: typeof raw.period === 'number' ? raw.period : undefined,
        groupId: raw.groupId ? String(raw.groupId) : undefined,
        groupName: raw.groupName ? String(raw.groupName) : undefined,
    };
}
export function normalizeProfessorClass(raw) {
    const code = String(raw.code ?? raw.courseCode ?? '');
    const title = String(raw.title ?? raw.courseName ?? '');
    const time = String(raw.time ?? raw.schedule ?? '');
    return {
        id: String(raw.id ?? code),
        code,
        title,
        titleAr: raw.titleAr ? String(raw.titleAr) : undefined,
        level: String(raw.level ?? raw.type ?? ''),
        students: Number(raw.students ?? 0),
        room: String(raw.room ?? raw.hall ?? ''),
        time,
        schedule: time,
        credits: Number(raw.credits ?? raw.courseCredits ?? 3),
        progress: typeof raw.progress === 'number' ? raw.progress : 0.6,
    };
}
export function normalizeProfessorMaterial(raw, idx) {
    const title = String(raw.title ?? raw.name ?? raw.fileName ?? `Material ${idx + 1}`);
    const rawType = String(raw.format ?? raw.type ?? raw.fileType ?? 'PDF');
    const format = rawType.toUpperCase().includes('ZIP')
        ? 'ZIP'
        : rawType.toUpperCase().includes('PPT')
            ? 'PPTX'
            : rawType.toUpperCase().includes('DOC')
                ? 'DOCX'
                : 'PDF';
    const category = String(raw.category ?? raw.type ?? 'Lectures');
    return {
        id: String(raw.id ?? `prof_mat_${idx}`),
        title,
        name: raw.name ? String(raw.name) : title,
        type: String(raw.type ?? category),
        size: formatBytes(raw.size ?? raw.fileSize) || '—',
        date: formatDateString(raw.date ?? raw.createdAt) || '',
        format,
        category,
        fileUrl: raw.fileUrl ? String(raw.fileUrl) : undefined,
    };
}
export function normalizeSubmission(raw) {
    return {
        id: String(raw.id ?? ''),
        studentName: String(raw.studentName ?? ''),
        studentId: String(raw.studentId ?? ''),
        classCode: String(raw.classCode ?? ''),
        course: String(raw.course ?? ''),
        assignmentTitle: String(raw.assignmentTitle ?? raw.assignment ?? 'Assignment'),
        submittedAt: String(raw.submittedAt ?? raw.submissionDate ?? ''),
        fileName: String(raw.fileName ?? 'submission.pdf'),
        fileSize: formatBytes(raw.fileSize),
        fileUrl: raw.fileUrl ? String(raw.fileUrl) : undefined,
        notes: raw.notes ? String(raw.notes) : undefined,
        isGraded: Boolean(raw.isGraded),
        grade: String(raw.grade ?? ''),
        feedback: String(raw.feedback ?? ''),
        maxScore: String(raw.maxScore ?? '100'),
        college: raw.college ? String(raw.college) : undefined,
        major: raw.major ? String(raw.major) : undefined,
        level: raw.level ? String(raw.level) : undefined,
        email: raw.email ? String(raw.email) : undefined,
        phone: raw.phone ? String(raw.phone) : undefined,
    };
}
