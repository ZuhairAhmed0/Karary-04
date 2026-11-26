export const MOCK_CONFIG = {
    enabled: import.meta.env.VITE_USE_MOCK !== 'false',
    studentId: '1111',
    professorId: '2222',
    adminId: '3333',
    defaultPassword: '0000',
    isBypassCredentials(id, password) {
        const cleanId = id.trim();
        const cleanPass = password.trim();
        if (cleanPass !== this.defaultPassword)
            return false;
        return cleanId === this.studentId || cleanId === this.professorId || cleanId === this.adminId;
    },
};
const DEMO_SESSION_KEY = 'karary_demo_user';
export function getDemoSessionUser() {
    try {
        const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
        if (!raw)
            return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' && parsed.id ? parsed : null;
    }
    catch {
        return null;
    }
}
export function setDemoSessionUser(user) {
    try {
        if (user) {
            window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user));
        }
    }
    catch {
        // ignore storage errors
    }
}
export function clearDemoSession() {
    try {
        window.sessionStorage.removeItem(DEMO_SESSION_KEY);
    }
    catch {
        // ignore storage errors
    }
}
export function shouldUseMock() {
    return MOCK_CONFIG.enabled || Boolean(getDemoSessionUser());
}
function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    bytes.forEach((b) => {
        binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function generateMockJwt(userId, role, fullName) {
    const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const exp = 4102444800; // 2100-01-01
    const payload = toBase64Url(JSON.stringify({
        sub: userId,
        userId,
        role,
        fullName,
        exp,
    }));
    return `${header}.${payload}.mock_karary_signature`;
}
export function mockLogin(id, password) {
    const cleanId = id.trim();
    const cleanPass = password.trim();
    if (cleanId === MOCK_CONFIG.studentId && cleanPass === MOCK_CONFIG.defaultPassword) {
        const fullName = 'أحمد محمد عثمان';
        return {
            success: true,
            accessToken: generateMockJwt(MOCK_CONFIG.studentId, 'student', fullName),
            refreshToken: 'mock_student_refresh_token_1111',
            expiresIn: 86400 * 365,
            user: {
                id: MOCK_CONFIG.studentId,
                role: 'student',
                fullName,
                fullNameEn: 'Ahmed Mohamed Osman',
                email: 'ahmed.mohamed@karary.edu.sd',
                department: 'Software Engineering',
            },
        };
    }
    if (cleanId === MOCK_CONFIG.professorId && cleanPass === MOCK_CONFIG.defaultPassword) {
        const fullName = 'أ.د. طارق حسن عثمان';
        return {
            success: true,
            accessToken: generateMockJwt(MOCK_CONFIG.professorId, 'professor', fullName),
            refreshToken: 'mock_professor_refresh_token_2222',
            expiresIn: 86400 * 365,
            user: {
                id: MOCK_CONFIG.professorId,
                role: 'professor',
                fullName,
                fullNameEn: 'Prof. Dr. Tarig Hassan Osman',
                email: 'tarig.hassan@karary.edu.sd',
                department: 'Software Engineering',
            },
        };
    }
    if (cleanId === MOCK_CONFIG.adminId && cleanPass === MOCK_CONFIG.defaultPassword) {
        const fullName = 'إدارة الجامعة';
        return {
            success: true,
            accessToken: generateMockJwt(MOCK_CONFIG.adminId, 'admin', fullName),
            refreshToken: 'mock_admin_refresh_token_3333',
            expiresIn: 86400 * 365,
            user: { id: MOCK_CONFIG.adminId, role: 'admin', fullName, fullNameEn: 'University Administration' },
        };
    }
    return {
        success: false,
        message: 'Invalid credentials. Use 1111, 2222 or 3333 with PIN 0000 for demo access.',
    };
}
export const mockStudentProfile = {
    id: '1111',
    fullName: 'Ahmed Mohamed Osman',
    fullNameAr: 'أحمد محمد عثمان',
    college: 'Faculty of Computer Science & Information Technology',
    collegeAr: 'كلية علوم الحاسوب وتقانة المعلومات',
    major: 'Software Engineering',
    majorAr: 'هندسة البرمجيات',
    department: 'Department of Software Engineering',
    departmentAr: 'قسم هندسة البرمجيات',
    batch: '28',
    batchAr: 'الدفعة 28',
    gpa: '3.84',
    academicStanding: 'Excellent',
    standing: 'ممتاز',
    advisor: 'Prof. Dr. Tarig Hassan Osman',
    advisorAr: 'أ.د. طارق حسن عثمان',
    email: 'ahmed.mohamed@karary.edu.sd',
    phone: '+249 91 234 5678',
    level: 'Level 3 - Semester 5',
    creditsCompleted: 69,
    currentCredits: 19,
};
export const mockProfessorProfile = {
    id: '2222',
    facultyId: 'FAC-2222',
    fullName: 'Prof. Dr. Tarig Hassan Osman',
    fullNameAr: 'أ.د. طارق حسن عثمان',
    title: 'Professor & Head of Department',
    titleAr: 'أستاذ دكتور ورئيس قسم هندسة البرمجيات',
    college: 'Faculty of Computer Science & Information Technology',
    collegeAr: 'كلية علوم الحاسوب وتقانة المعلومات',
    department: 'Department of Software Engineering',
    departmentAr: 'قسم هندسة البرمجيات',
    officeLocation: 'Building B, Room 204',
    officeLocationAr: 'مبنى ب، مكتب 204',
    officeHours: 'Sun & Tue: 10:00 - 12:00',
    officeHoursAr: 'الأحد والثلاثاء: 10:00 - 12:00',
    email: 'tarig.hassan@karary.edu.sd',
    phone: '+249 91 876 5432',
    coursesCount: 4,
    totalStudents: 229,
    pendingReviews: 2,
};
const mockCoursesState = [
    {
        id: 'course_cs301',
        code: 'CS301',
        title: 'Operating Systems',
        professor: 'Prof. Dr. Tarig Hassan',
        credits: 4,
        type: 'Core',
        status: 'In Progress',
        accentColor: '#0D8140',
        progress: 0.65,
        hasPendingTasks: true,
        semester: 'Semester 5 (Fall 2026)',
        description: 'In-depth study of modern operating system principles: process concurrency, threads, CPU scheduling algorithms, memory virtualization, paging, file systems, and Linux kernel programming.',
        scheduleTime: 'Sun & Tue • 08:00 - 10:00',
        scheduleHall: 'Hall C1 (Amphitheater)',
        scheduleDayOfWeek: 0,
        schedulePeriod: 1,
        materials: [
            {
                id: 'mat_cs301_1',
                title: 'Lecture 1: OS Architectures & Dual-Mode Operation',
                type: 'Lecture Slides',
                size: '3.4 MB',
                date: '2026-09-15',
                format: 'PDF',
                helpsWith: 'Introduction, kernel vs user mode, system calls',
                helpsWithAr: 'مقدمة معمارية نظم التشغيل وأنماط العمل واستدعاءات النواة',
            },
            {
                id: 'mat_cs301_2',
                title: 'Lecture 2: Processes, Thread Pools & Concurrency',
                type: 'Lecture Slides',
                size: '4.1 MB',
                date: '2026-09-22',
                format: 'PDF',
                helpsWith: 'Process control blocks, context switching, pthreads',
                helpsWithAr: 'هياكل العمليات والتحويل السياقي والخيوط المتزامنة',
            },
            {
                id: 'mat_cs301_3',
                title: 'Lecture 3: CPU Scheduling Algorithms & Semaphores',
                type: 'Lecture Slides',
                size: '2.8 MB',
                date: '2026-10-01',
                format: 'PDF',
                helpsWith: 'Round Robin, Multi-level feedback queues, Mutex',
                helpsWithAr: 'خوارزميات جدولة المعالج وأقفال المزامنة',
            },
            {
                id: 'mat_cs301_4',
                title: 'Lab Manual: Linux System Calls & Kernel Modules',
                type: 'Lab Manual',
                size: '5.2 MB',
                date: '2026-10-10',
                format: 'PDF',
                helpsWith: 'C/C++ POSIX APIs, fork(), exec(), waitpid() practicals',
                helpsWithAr: 'دليل التجارب المعملية لاستدعاءات لينكس ونماذج النواة',
            },
            {
                id: 'mat_cs301_5',
                title: 'Course Syllabus & Grading Matrix 2026/2027',
                type: 'Syllabus',
                size: '1.2 MB',
                date: '2026-09-10',
                format: 'PDF',
                helpsWith: 'Course timeline, midterms, lab evaluations, textbook list',
                helpsWithAr: 'المخطط الدراسي والتوزيع الزمني ودرجات التقييم',
            },
        ],
        helpingResources: [
            {
                id: 'hr_cs301_1',
                title: 'MIT 6.828: Operating System Engineering',
                titleAr: 'جامعة MIT: هندسة وتصميم نظم التشغيل',
                type: 'youtube',
                url: 'https://www.youtube.com/playlist?list=PLfjdvB25zXn43q8RCEjK4f8e65_HqV-1S',
                provider: 'YouTube • MIT OpenCourseWare',
                providerAr: 'يوتيوب • كورسات MIT المفتوحة',
                durationOrMeta: '24 Lectures • Video Series',
                durationOrMetaAr: '24 محاضرة • سلسلة فيديو شاملة',
                helpsWith: 'Deep conceptual understanding of kernels & virtual memory',
                helpsWithAr: 'فهم عميق لبناء النواة وإدارة الذاكرة الافتراضية',
            },
            {
                id: 'hr_cs301_2',
                title: 'Operating Systems: Three Easy Pieces (OSTEP Book)',
                titleAr: 'كتاب نظم التشغيل: ثلاث قطع يسيرة (OSTEP)',
                type: 'web',
                url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
                provider: 'University of Wisconsin-Madison',
                providerAr: 'جامعة ويسكونسن ماديسون',
                durationOrMeta: 'Full Free Textbook & Homework Code',
                durationOrMetaAr: 'كتاب دراسي مجاني كامل مع تمارين برمجية',
                helpsWith: 'Best textbook with virtualization, concurrency, and persistence',
                helpsWithAr: 'المرجع الرئيسي لتمارين ومفاهيم المزامنة والتخزين',
            },
        ],
        assignments: [
            {
                id: 'task_cs301_1',
                title: 'Kernel Process Scheduler Simulation (C++)',
                deadline: '2026-11-02',
                priority: 'high',
                color: '#0D8140',
                description: 'Implement a preemptive priority scheduling simulator in C++ with multi-level feedback queues. Measure average turnaround time and waiting time across 50 simulated workloads.',
                checklist: [
                    { id: 'c1', text: 'Parse workload trace file with process arrival times', completed: true },
                    { id: 'c2', text: 'Implement Round Robin with dynamic time-slice', completed: true },
                    { id: 'c3', text: 'Implement Multi-Level Feedback Queue with starvation prevention', completed: false },
                    { id: 'c4', text: 'Plot turnaround vs waiting time charts in Python/Matplotlib', completed: false },
                    { id: 'c5', text: 'Write PDF technical report with benchmarking analysis', completed: false },
                ],
                attachments: [
                    { name: 'workload_trace_sample.csv', size: '240 KB' },
                    { name: 'project_rubric_specification.pdf', size: '1.4 MB' },
                ],
                daysLeft: '6 days left',
                progress: 0.4,
                status: 'inProgress',
                course: 'CS301',
                isProject: true,
            },
        ],
    },
    {
        id: 'course_cs302',
        code: 'CS302',
        title: 'Database Systems II',
        professor: 'Prof. Dr. Tarig Hassan',
        credits: 3,
        type: 'Core',
        status: 'In Progress',
        accentColor: '#1565C0',
        progress: 0.72,
        hasPendingTasks: true,
        semester: 'Semester 5 (Fall 2026)',
        description: 'Advanced query optimization engines, index structures (B+ trees, LSM-trees), transaction processing, write-ahead logging (WAL), ACID guarantees, and distributed multi-master consensus.',
        scheduleTime: 'Mon & Wed • 10:30 - 12:30',
        scheduleHall: 'Hall A2',
        scheduleDayOfWeek: 1,
        schedulePeriod: 2,
        materials: [
            {
                id: 'mat_cs302_1',
                title: 'Lecture 1: Query Execution Plans & Relational Algebra Optimization',
                type: 'Lecture Slides',
                size: '3.1 MB',
                date: '2026-09-18',
                format: 'PDF',
                helpsWith: 'Cost-based optimizers, join algorithms (Hash Join, Merge Join)',
            },
            {
                id: 'mat_cs302_2',
                title: 'Lecture 2: Transaction Concurrency Control & Strict 2PL',
                type: 'Lecture Slides',
                size: '2.9 MB',
                date: '2026-09-25',
                format: 'PDF',
                helpsWith: 'Serializability, lock managers, deadlock resolution',
            },
            {
                id: 'mat_cs302_3',
                title: 'Lab Guide: PostgreSQL Query Profiling & EXPLAIN ANALYZE',
                type: 'Lab Manual',
                size: '3.8 MB',
                date: '2026-10-08',
                format: 'PDF',
                helpsWith: 'Practical PostgreSQL indexing, index scans vs sequential scans',
            },
        ],
        helpingResources: [
            {
                id: 'hr_cs302_1',
                title: 'CMU 15-445/645: Database Systems (Andy Pavlo)',
                titleAr: 'جامعة كارنيجي ميلون: هندسة قواعد البيانات المتقدمة',
                type: 'youtube',
                url: 'https://www.youtube.com/playlist?list=PLSE8ODhjZXjbohkNBWQs_otTrBTrjyohi',
                provider: 'YouTube • Carnegie Mellon University',
                providerAr: 'يوتيوب • جامعة كارنيجي ميلون',
                durationOrMeta: '27 Lectures • Full Semester Course',
                durationOrMetaAr: '27 محاضرة • كورس كامل ومحدث',
                helpsWith: 'State-of-the-art database internal storage & execution engines',
            },
        ],
        assignments: [
            {
                id: 'task_cs302_1',
                title: 'B+ Tree Index Implementation & Benchmark',
                deadline: '2026-11-08',
                priority: 'high',
                color: '#1565C0',
                description: 'Build an in-memory B+ Tree index with leaf node linked lists, supporting concurrent insert, search, range scans, and node splitting.',
                checklist: [
                    { id: 'c201', text: 'Implement internal & leaf node structures', completed: true },
                    { id: 'c202', text: 'Implement search and range iterator', completed: true },
                    { id: 'c203', text: 'Implement split operation on full leaf', completed: false },
                    { id: 'c204', text: 'Benchmark lookup speed vs std::map', completed: false },
                ],
                attachments: [{ name: 'b_tree_starter_pack.zip', size: '3.1 MB' }],
                daysLeft: '12 days left',
                progress: 0.5,
                status: 'inProgress',
                course: 'CS302',
                isProject: false,
            },
        ],
    },
    {
        id: 'course_cs303',
        code: 'CS303',
        title: 'Computer Networks',
        professor: 'Dr. Fatima Elamin',
        credits: 3,
        type: 'Core',
        status: 'In Progress',
        accentColor: '#E65100',
        progress: 0.58,
        hasPendingTasks: true,
        semester: 'Semester 5 (Fall 2026)',
        description: 'Network architectures, layered protocols, TCP/IP stack, socket programming, routing protocols (OSPF, BGP), and packet inspection using Wireshark.',
        scheduleTime: 'Tue • 13:00 - 15:00 & Thu • 10:30 - 12:30',
        scheduleHall: 'Lab 3 (Networking)',
        scheduleDayOfWeek: 2,
        schedulePeriod: 3,
        materials: [
            {
                id: 'mat_cs303_1',
                title: 'Module 1: The Internet & OSI 7-Layer Architecture',
                type: 'Lecture Slides',
                size: '4.5 MB',
                date: '2026-09-14',
                format: 'PDF',
                helpsWith: 'Packet switching, physical & data link layer concepts',
            },
            {
                id: 'mat_cs303_2',
                title: 'Module 2: Transport Layer: TCP Flow & Congestion Control',
                type: 'Lecture Slides',
                size: '3.9 MB',
                date: '2026-09-28',
                format: 'PDF',
                helpsWith: '3-way handshake, sliding window, Reno, Cubic',
            },
            {
                id: 'mat_cs303_3',
                title: 'Wireshark Packet Capture & Protocol Analysis Lab',
                type: 'Lab Manual',
                size: '12.4 MB',
                date: '2026-10-12',
                format: 'ZIP',
                helpsWith: 'Hands-on PCAP analysis for HTTP, DNS, TCP headers',
            },
        ],
        helpingResources: [
            {
                id: 'hr_cs303_1',
                title: 'Computer Networks: A Systems Approach',
                titleAr: 'شبكات الحاسوب: مدخل هندسة النظم',
                type: 'web',
                url: 'https://book.systemsapproach.org/',
                provider: 'Systems Approach',
                durationOrMeta: 'Open Source Living Textbook',
                helpsWith: 'Clear diagrams of packet headers and congestion control',
            },
        ],
        assignments: [
            {
                id: 'task_cs303_1',
                title: 'Socket Programming: Multi-threaded HTTP Server in Python',
                deadline: '2026-10-29',
                priority: 'high',
                color: '#E65100',
                description: 'Develop a multi-threaded HTTP/1.1 server using raw TCP sockets that serves static files, handles HTTP GET/POST, and sets appropriate MIME types.',
                checklist: [
                    { id: 'c301', text: 'Set up TCP listener socket and thread pool', completed: true },
                    { id: 'c302', text: 'Parse HTTP request line and headers', completed: true },
                    { id: 'c303', text: 'Send 200 OK with correct Content-Type', completed: true },
                    { id: 'c304', text: 'Handle 404 Not Found error responses', completed: true },
                ],
                attachments: [{ name: 'lab_spec_http_server.pdf', size: '850 KB' }],
                daysLeft: 'Due in 2 days',
                progress: 1.0,
                status: 'completed',
                course: 'CS303',
                isProject: false,
            },
        ],
    },
    {
        id: 'course_cs304',
        code: 'CS304',
        title: 'Software Engineering',
        professor: 'Prof. Dr. Tarig Hassan',
        credits: 3,
        type: 'Core',
        status: 'In Progress',
        accentColor: '#6A1B9A',
        progress: 0.8,
        hasPendingTasks: true,
        semester: 'Semester 5 (Fall 2026)',
        description: 'Software lifecycle models, Agile Scrum, requirements engineering, architectural patterns, Domain-Driven Design (DDD), CI/CD pipelines, and software quality assurance.',
        scheduleTime: 'Sun • 10:30 - 12:30 & Thu • 08:00 - 10:00',
        scheduleHall: 'Hall B1',
        scheduleDayOfWeek: 0,
        schedulePeriod: 2,
        materials: [
            {
                id: 'mat_cs304_1',
                title: 'Lecture 1: Agile Methodologies & Scrum Ceremonies',
                type: 'Lecture Slides',
                size: '6.2 MB',
                date: '2026-09-17',
                format: 'PPTX',
                helpsWith: 'Sprint planning, user stories, retrospectives',
            },
            {
                id: 'mat_cs304_2',
                title: 'Lecture 2: Architecture Patterns & Domain-Driven Design',
                type: 'Lecture Slides',
                size: '4.8 MB',
                date: '2026-10-03',
                format: 'PDF',
                helpsWith: 'Layered architecture, Hexagonal architecture, Entities & Value objects',
            },
        ],
        helpingResources: [
            {
                id: 'hr_cs304_1',
                title: 'Clean Architecture by Robert C. Martin',
                titleAr: 'المعمارية النظيفة - روبرت مارتن',
                type: 'docs',
                url: 'https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html',
                provider: 'The Clean Code Blog',
                durationOrMeta: 'Standard Reference',
                helpsWith: 'Decoupling domain business rules from UI and framework logic',
            },
        ],
        assignments: [
            {
                id: 'task_cs304_1',
                title: 'SRS Document & UML Architecture Specification',
                deadline: '2026-11-05',
                priority: 'medium',
                color: '#6A1B9A',
                description: 'Write an IEEE 830 compliant Software Requirements Specification (SRS) for the Karary Hall Management system, complete with Use Case, Sequence, and Class diagrams.',
                checklist: [
                    { id: 'c401', text: 'Document Functional & Non-Functional requirements', completed: true },
                    { id: 'c402', text: 'Draw System Use Case Diagram in PlantUML', completed: true },
                    { id: 'c403', text: 'Draw Database ERD and Schema Mappings', completed: false },
                    { id: 'c404', text: 'Complete IEEE 830 document compilation', completed: false },
                ],
                attachments: [{ name: 'ieee_830_template.docx', size: '520 KB' }],
                daysLeft: '9 days left',
                progress: 0.5,
                status: 'inProgress',
                course: 'CS304',
                isProject: true,
            },
        ],
    },
    {
        id: 'course_cs305',
        code: 'CS305',
        title: 'Artificial Intelligence & Machine Learning',
        professor: 'Dr. Khalid Ibrahim',
        credits: 3,
        type: 'Elective',
        status: 'In Progress',
        accentColor: '#00838F',
        progress: 0.45,
        hasPendingTasks: false,
        semester: 'Semester 5 (Fall 2026)',
        description: 'Problem solving by search (A*, Minimax), knowledge representation, probabilistic reasoning, machine learning foundations, supervised learning, neural networks, and computer vision.',
        scheduleTime: 'Mon • 08:00 - 10:00 & Wed • 13:00 - 15:00',
        scheduleHall: 'Hall A1',
        scheduleDayOfWeek: 1,
        schedulePeriod: 1,
        materials: [
            {
                id: 'mat_cs305_1',
                title: 'Lecture 1: Informed Search Strategies (A* and Heuristics)',
                type: 'Lecture Slides',
                size: '4.2 MB',
                date: '2026-09-21',
                format: 'PDF',
                helpsWith: 'Admissible & consistent heuristics, graph search',
            },
            {
                id: 'mat_cs305_2',
                title: 'Jupyter Notebooks: Neural Networks & PyTorch Basics',
                type: 'Lab Manual',
                size: '14.5 MB',
                date: '2026-10-15',
                format: 'ZIP',
                helpsWith: 'Tensors, gradient descent, building simple MLP classifiers',
            },
        ],
        helpingResources: [
            {
                id: 'hr_cs305_1',
                title: 'CS50 AI with Python (Harvard University)',
                titleAr: 'مقدمة في الذكاء الاصطناعي - جامعة هارفارد',
                type: 'youtube',
                url: 'https://cs50.harvard.edu/ai/',
                provider: 'Harvard University',
                durationOrMeta: '10 Video Lectures & Coding Labs',
                helpsWith: 'Interactive coding assignments for search & neural nets',
            },
        ],
        assignments: [],
    },
    {
        id: 'course_cs306',
        code: 'CS306',
        title: 'Mobile Application Development',
        professor: 'Prof. Dr. Tarig Hassan',
        credits: 3,
        type: 'Core',
        status: 'In Progress',
        accentColor: '#2E7D32',
        progress: 0.9,
        hasPendingTasks: true,
        semester: 'Semester 5 (Fall 2026)',
        description: 'Cross-platform mobile & web engineering. Clean Architecture, asynchronous streams, persistent storage, REST API consumption, localization (Arabic/English), and responsive design.',
        scheduleTime: 'Wed • 08:00 - 10:00',
        scheduleHall: 'Lab 2 (Mobile Lab)',
        scheduleDayOfWeek: 3,
        schedulePeriod: 1,
        materials: [
            {
                id: 'mat_cs306_1',
                title: 'Module 1: Cross-Platform Architecture & Layout System',
                type: 'Lecture Slides',
                size: '5.1 MB',
                date: '2026-09-16',
                format: 'PDF',
                helpsWith: 'Component trees, state hooks, custom animations',
            },
            {
                id: 'mat_cs306_2',
                title: 'Module 2: State Management & REST API Integration',
                type: 'Lecture Slides',
                size: '4.6 MB',
                date: '2026-09-30',
                format: 'PDF',
                helpsWith: 'Context providers, Axios interceptors, JWT token refresh',
            },
            {
                id: 'mat_cs306_3',
                title: 'Karary UI Design System & Component Library Guidelines',
                type: 'Syllabus',
                size: '2.4 MB',
                date: '2026-10-05',
                format: 'PDF',
                helpsWith: 'Design tokens, Cairo typography, RTL localization standards',
            },
        ],
        helpingResources: [
            {
                id: 'hr_cs306_1',
                title: 'Material UI & RTL Best Practices',
                titleAr: 'توثيق واجهات Material UI ودعم RTL',
                type: 'docs',
                url: 'https://mui.com/material-ui/guides/right-to-left/',
                provider: 'MUI Documentation',
                durationOrMeta: 'Official Documentation & Guides',
                helpsWith: 'Best practices for RTL Arabic layouts and responsive design',
            },
        ],
        assignments: [
            {
                id: 'task_cs306_1',
                title: 'Karary University Portal: Milestone 1',
                deadline: '2026-10-31',
                priority: 'high',
                color: '#2E7D32',
                description: 'Implement the full portal client with persona routing (Student / Professor), authenticated Axios layer, weekly timetable dialogs, and bilingual RTL Arabic support.',
                checklist: [
                    { id: 'c601', text: 'Implement Multi-Persona Routing & Auth Context', completed: true },
                    { id: 'c602', text: 'Build Student Portal with course cards and weekly schedule', completed: true },
                    { id: 'c603', text: 'Build Professor Portal with classes & submission grading', completed: true },
                    { id: 'c604', text: 'Full Arabic & English localization with Cairo font', completed: true },
                ],
                attachments: [{ name: 'milestone_specifications.pdf', size: '1.8 MB' }],
                daysLeft: 'Due in 4 days',
                progress: 1.0,
                status: 'completed',
                course: 'CS306',
                isProject: true,
            },
        ],
    },
];
export const mockSchedule = [
    {
        id: 'sch_sun_1',
        time: '08:00 - 10:00',
        title: 'CS301 • Operating Systems',
        location: 'Hall C1 (Amphitheater)',
        instructor: 'Prof. Dr. Tarig Hassan',
        status: 'future',
        courseCode: 'CS301',
        dayOfWeek: 0,
        period: 1,
        groupName: 'Batch 28 - Section A',
    },
    {
        id: 'sch_sun_2',
        time: '10:30 - 12:30',
        title: 'CS304 • Software Engineering',
        location: 'Hall B1',
        instructor: 'Prof. Dr. Tarig Hassan',
        status: 'future',
        courseCode: 'CS304',
        dayOfWeek: 0,
        period: 2,
        groupName: 'Batch 28 - All Sections',
    },
    {
        id: 'sch_mon_1',
        time: '08:00 - 10:00',
        title: 'CS305 • Artificial Intelligence',
        location: 'Hall A1',
        instructor: 'Dr. Khalid Ibrahim',
        status: 'future',
        courseCode: 'CS305',
        dayOfWeek: 1,
        period: 1,
        groupName: 'Batch 28 - Section A',
    },
    {
        id: 'sch_mon_2',
        time: '10:30 - 12:30',
        title: 'CS302 • Database Systems II',
        location: 'Hall A2',
        instructor: 'Prof. Dr. Tarig Hassan',
        status: 'future',
        courseCode: 'CS302',
        dayOfWeek: 1,
        period: 2,
        groupName: 'Batch 28 - Section A & B',
    },
    {
        id: 'sch_tue_1',
        time: '08:00 - 10:00',
        title: 'CS301 • Operating Systems',
        location: 'Hall C1 (Amphitheater)',
        instructor: 'Prof. Dr. Tarig Hassan',
        status: 'future',
        courseCode: 'CS301',
        dayOfWeek: 2,
        period: 1,
        groupName: 'Batch 28 - Section A',
    },
    {
        id: 'sch_tue_2',
        time: '13:00 - 15:00',
        title: 'CS303 • Computer Networks Lab',
        location: 'Lab 3 (Networking Lab)',
        instructor: 'Dr. Fatima Elamin',
        status: 'future',
        courseCode: 'CS303',
        dayOfWeek: 2,
        period: 3,
        groupName: 'Batch 28 - Lab Group 1',
    },
    {
        id: 'sch_wed_1',
        time: '08:00 - 10:00',
        title: 'CS306 • Mobile App Development',
        location: 'Lab 2 (Mobile Lab)',
        instructor: 'Prof. Dr. Tarig Hassan',
        status: 'future',
        courseCode: 'CS306',
        dayOfWeek: 3,
        period: 1,
        groupName: 'Batch 28 - Section A',
    },
    {
        id: 'sch_wed_2',
        time: '10:30 - 12:30',
        title: 'CS302 • Database Systems II Lab',
        location: 'Lab 1 (Database Lab)',
        instructor: 'Prof. Dr. Tarig Hassan',
        status: 'future',
        courseCode: 'CS302',
        dayOfWeek: 3,
        period: 2,
        groupName: 'Batch 28 - Lab Group 2',
    },
    {
        id: 'sch_thu_1',
        time: '08:00 - 10:00',
        title: 'CS304 • Software Engineering Tutorial',
        location: 'Hall B1',
        instructor: 'Prof. Dr. Tarig Hassan',
        status: 'future',
        courseCode: 'CS304',
        dayOfWeek: 4,
        period: 1,
        groupName: 'Batch 28 - All Sections',
    },
    {
        id: 'sch_thu_2',
        time: '10:30 - 12:30',
        title: 'CS303 • Computer Networks',
        location: 'Hall A2',
        instructor: 'Dr. Fatima Elamin',
        status: 'future',
        courseCode: 'CS303',
        dayOfWeek: 4,
        period: 2,
        groupName: 'Batch 28 - Section B',
    },
];
export const mockProfessorClasses = [
    {
        id: 'class_cs301',
        code: 'CS301',
        title: 'Operating Systems',
        titleAr: 'نظم التشغيل',
        level: 'Level 3',
        students: 64,
        room: 'Hall C1 (Amphitheater)',
        time: 'Sun & Tue • 08:00 - 10:00',
        schedule: 'Sun & Tue • 08:00 - 10:00',
        credits: 4,
        progress: 0.65,
    },
    {
        id: 'class_cs302',
        code: 'CS302',
        title: 'Database Systems II',
        titleAr: 'أنظمة قواعد البيانات 2',
        level: 'Level 3',
        students: 58,
        room: 'Hall A2',
        time: 'Mon & Wed • 10:30 - 12:30',
        schedule: 'Mon & Wed • 10:30 - 12:30',
        credits: 3,
        progress: 0.72,
    },
    {
        id: 'class_cs304',
        code: 'CS304',
        title: 'Software Engineering',
        titleAr: 'هندسة البرمجيات',
        level: 'Level 3',
        students: 62,
        room: 'Hall B1',
        time: 'Sun • 10:30 & Thu • 08:00',
        schedule: 'Sun • 10:30 & Thu • 08:00',
        credits: 3,
        progress: 0.8,
    },
    {
        id: 'class_cs306',
        code: 'CS306',
        title: 'Mobile Application Development',
        titleAr: 'تطوير تطبيقات الموبايل',
        level: 'Level 4',
        students: 45,
        room: 'Lab 2 (Mobile Lab)',
        time: 'Wed • 08:00 - 10:00',
        schedule: 'Wed • 08:00 - 10:00',
        credits: 3,
        progress: 0.9,
    },
];
const mockProfessorMaterialsState = {
    CS301: [
        {
            id: 'prof_mat_1',
            title: 'Chapter 1: Operating System Architectures & System Calls',
            type: 'Lecture Slides',
            size: '3.4 MB',
            date: '2026-09-15',
            format: 'PDF',
            category: 'Lectures',
        },
        {
            id: 'prof_mat_2',
            title: 'Chapter 2: Concurrency, Threads & Mutual Exclusion',
            type: 'Lecture Slides',
            size: '4.1 MB',
            date: '2026-09-22',
            format: 'PDF',
            category: 'Lectures',
        },
        {
            id: 'prof_mat_3',
            title: 'Lab 1: POSIX Fork, Exec & Pipe Programming',
            type: 'Lab Manual',
            size: '5.2 MB',
            date: '2026-10-10',
            format: 'PDF',
            category: 'Labs',
        },
    ],
    CS302: [
        {
            id: 'prof_mat_4',
            title: 'Lecture 1: Query Execution & Relational Algebra Operators',
            type: 'Lecture Slides',
            size: '3.1 MB',
            date: '2026-09-18',
            format: 'PDF',
            category: 'Lectures',
        },
        {
            id: 'prof_mat_5',
            title: 'Lab 1: PostgreSQL Index Tuning & Benchmark Script',
            type: 'Lab Manual',
            size: '3.8 MB',
            date: '2026-10-08',
            format: 'PDF',
            category: 'Labs',
        },
    ],
    CS304: [
        {
            id: 'prof_mat_6',
            title: 'Lecture 1: Agile Methodologies & Scrum Framework',
            type: 'Lecture Slides',
            size: '6.2 MB',
            date: '2026-09-17',
            format: 'PPTX',
            category: 'Lectures',
        },
    ],
    CS306: [
        {
            id: 'prof_mat_7',
            title: 'Module 1: React MUI Architecture & Design Tokens',
            type: 'Reference',
            size: '5.1 MB',
            date: '2026-09-16',
            format: 'PDF',
            category: 'References',
        },
    ],
};
const mockSubmissionsState = [
    {
        id: 'sub_101',
        studentName: 'أحمد محمد عثمان (Ahmed Mohamed)',
        studentId: '1111',
        classCode: 'CS301',
        course: 'CS301 • Operating Systems',
        assignmentTitle: 'Kernel Process Scheduler Simulation (C++)',
        submittedAt: '2026-10-22 19:45',
        fileName: 'kernel_scheduler_1111.zip',
        fileSize: '4.2 MB',
        notes: 'Implemented dynamic time-quantum MLFQ and benchmarked against Linux CFS.',
        isGraded: false,
        grade: '',
        feedback: '',
        maxScore: '100',
        college: 'كلية علوم الحاسوب وتقانة المعلومات',
        major: 'هندسة البرمجيات',
        level: 'Level 3 - Semester 5',
        email: 'ahmed.mohamed@karary.edu.sd',
        phone: '+249 91 234 5678',
    },
    {
        id: 'sub_102',
        studentName: 'عمر فاروق البشير (Omar Farouk)',
        studentId: '1124',
        classCode: 'CS301',
        course: 'CS301 • Operating Systems',
        assignmentTitle: 'Kernel Process Scheduler Simulation (C++)',
        submittedAt: '2026-10-21 16:12',
        fileName: 'scheduler_omar_1124.cpp',
        fileSize: '1.8 MB',
        notes: 'Completed standard Round Robin queue with unit test suite.',
        isGraded: true,
        grade: '95',
        feedback: 'Excellent code architecture, thorough test suite, and clear comments.',
        maxScore: '100',
        college: 'كلية علوم الحاسوب وتقانة المعلومات',
        major: 'علوم الحاسوب',
        level: 'Level 3 - Semester 5',
        email: 'omar.farouk@karary.edu.sd',
        phone: '+249 91 554 1122',
    },
    {
        id: 'sub_103',
        studentName: 'سارة علي بابكر (Sara Ali)',
        studentId: '1135',
        classCode: 'CS302',
        course: 'CS302 • Database Systems II',
        assignmentTitle: 'B+ Tree Index Implementation',
        submittedAt: '2026-10-20 22:10',
        fileName: 'b_tree_sara.zip',
        fileSize: '3.5 MB',
        notes: 'Supports concurrent reader threads via read-write locks.',
        isGraded: false,
        grade: '',
        feedback: '',
        maxScore: '100',
        college: 'كلية علوم الحاسوب وتقانة المعلومات',
        major: 'هندسة البرمجيات',
        level: 'Level 3 - Semester 5',
        email: 'sara.ali@karary.edu.sd',
        phone: '+249 92 778 3344',
    },
    {
        id: 'sub_104',
        studentName: 'مصطفى الهادي إبراهيم (Mustafa Elhadi)',
        studentId: '1148',
        classCode: 'CS304',
        course: 'CS304 • Software Engineering',
        assignmentTitle: 'SRS Document & UML Architecture',
        submittedAt: '2026-10-19 11:30',
        fileName: 'srs_mustafa_1148.pdf',
        fileSize: '2.1 MB',
        notes: 'IEEE 830 compliant document with comprehensive sequence diagrams.',
        isGraded: true,
        grade: '89',
        feedback: 'Good use case models. Non-functional security section could be more detailed.',
        maxScore: '100',
        college: 'كلية علوم الحاسوب وتقانة المعلومات',
        major: 'هندسة البرمجيات',
        level: 'Level 3 - Semester 5',
        email: 'mustafa.elhadi@karary.edu.sd',
        phone: '+249 91 990 7766',
    },
];
// ─── Interactive Accessors & Mutators ────────────────────────────────────────
export function getMockCourses() {
    return [...mockCoursesState];
}
export function getMockCourseById(id) {
    const clean = id.trim().toLowerCase();
    return (mockCoursesState.find((c) => c.id.toLowerCase() === clean || c.code.toLowerCase() === clean) ?? null);
}
export function getMockAssignmentById(id) {
    const clean = id.trim();
    for (const c of mockCoursesState) {
        const match = c.assignments.find((a) => a.id === clean);
        if (match)
            return match;
    }
    return null;
}
export function getMockProfessorMaterials(classCode) {
    const key = Object.keys(mockProfessorMaterialsState).find((k) => k.toLowerCase() === classCode.trim().toLowerCase());
    return key ? [...mockProfessorMaterialsState[key]] : [];
}
export function addMockProfessorMaterial(params) {
    const cls = mockProfessorClasses.find((c) => c.id.toLowerCase() === params.courseId.toLowerCase() ||
        c.code.toLowerCase() === params.courseId.toLowerCase());
    const key = cls?.code || params.courseId;
    const ext = params.file.name.split('.').pop()?.toUpperCase() || 'PDF';
    const sizeMb = params.file.size >= 1024 * 1024
        ? `${(params.file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(params.file.size / 1024))} KB`;
    const newItem = {
        id: `prof_mat_${Date.now()}`,
        title: params.title,
        type: params.category,
        size: sizeMb,
        date: new Date().toISOString().slice(0, 10),
        format: ext,
        category: params.category,
    };
    if (!mockProfessorMaterialsState[key]) {
        mockProfessorMaterialsState[key] = [];
    }
    mockProfessorMaterialsState[key].unshift(newItem);
}
export function submitMockAssignment(assignmentId, { file, notes }) {
    const sizeStr = file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const submission = {
        id: `sub_${Date.now()}`,
        fileName: file.name,
        fileSize: sizeStr,
        notes: (notes || '').trim(),
        isGraded: false,
        grade: '',
        feedback: '',
        maxScore: '100',
        submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    for (const c of mockCoursesState) {
        const asg = c.assignments.find((a) => a.id === assignmentId);
        if (asg) {
            asg.mySubmission = submission;
            break;
        }
    }
    return { success: true, message: 'Assignment submitted successfully', submission };
}
export function createMockAssignment(payload) {
    const clean = payload.courseId.trim().toLowerCase();
    const cls = mockProfessorClasses.find((c) => c.id.toLowerCase() === clean || c.code.toLowerCase() === clean);
    const courseCode = cls?.code || payload.courseId;
    const courseIdx = mockCoursesState.findIndex((c) => c.id.toLowerCase() === clean ||
        c.code.toLowerCase() === courseCode.toLowerCase());
    const newAsg = {
        id: `task_prof_${Date.now()}`,
        title: payload.assignmentName,
        deadline: payload.deadline.slice(0, 10),
        priority: 'high',
        color: '#0D8140',
        description: payload.description,
        checklist: [
            { id: 'chk_1', text: 'Review assignment requirements', completed: false },
            { id: 'chk_2', text: 'Submit final solution before deadline', completed: false },
        ],
        attachments: [],
        status: 'inProgress',
        course: courseCode,
        isProject: false,
    };
    if (courseIdx !== -1) {
        mockCoursesState[courseIdx] = {
            ...mockCoursesState[courseIdx],
            hasPendingTasks: true,
            assignments: [newAsg, ...mockCoursesState[courseIdx].assignments],
        };
    }
}
export function getMockSubmissions() {
    return [...mockSubmissionsState];
}
export function getMockSubmissionById(id) {
    return mockSubmissionsState.find((s) => s.id === id) ?? null;
}
export function gradeMockSubmission(id, grade, feedback) {
    const idx = mockSubmissionsState.findIndex((s) => s.id === id);
    if (idx !== -1) {
        mockSubmissionsState[idx] = {
            ...mockSubmissionsState[idx],
            grade,
            feedback,
            isGraded: true,
        };
    }
}
