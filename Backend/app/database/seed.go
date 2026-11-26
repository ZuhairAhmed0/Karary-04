package database

import (
	"fmt"
	"karary/app/security"
	"time"

	"gorm.io/gorm"
)

func strPtr(s string) *string { return &s }

// Seed populates the database with default colleges, batches, users, courses, schedules, materials, and announcements.
func Seed(db *gorm.DB) error {
	hashedPassword, err := security.HashPassword("0000")
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}
	nonDemoHash, err := security.HashPassword("1234")
	if err != nil {
		return fmt.Errorf("failed to hash non-demo password: %w", err)
	}

	// 1. Colleges
	colleges := []College{
		{ID: "CSIT", NameAr: "كلية علوم الحاسوب وتقانة المعلومات", NameEn: "Faculty of Computer Science & IT"},
		{ID: "ENG", NameAr: "كلية الهندسة", NameEn: "Faculty of Engineering"},
		{ID: "MED", NameAr: "كلية الطب", NameEn: "Faculty of Medicine"},
	}
	for _, c := range colleges {
		if err := db.Save(&c).Error; err != nil {
			return fmt.Errorf("seed college %s: %w", c.ID, err)
		}
	}

	// 2. Batches
	batches := []Batch{
		{
			ID:               "CSIT_28",
			Name:             "الدفعة 28 - هندسة البرمجيات",
			Faculty:          "كلية علوم الحاسوب وتقانة المعلومات",
			FacultyEn:        "Faculty of Computer Science & Information Technology",
			Specialization:   "هندسة البرمجيات",
			SpecializationEn: "Software Engineering",
			CollegeID:        "CSIT",
			BatchNumber:      "28",
		},
		{
			ID:               "CSIT_27",
			Name:             "الدفعة 27 - علوم الحاسوب",
			Faculty:          "كلية علوم الحاسوب وتقانة المعلومات",
			FacultyEn:        "Faculty of Computer Science & Information Technology",
			Specialization:   "علوم الحاسوب",
			SpecializationEn: "Computer Science",
			CollegeID:        "CSIT",
			BatchNumber:      "27",
		},
		{
			ID:               "CSIT_26",
			Name:             "الدفعة 26 - هندسة البرمجيات",
			Faculty:          "كلية علوم الحاسوب وتقانة المعلومات",
			FacultyEn:        "Faculty of Computer Science & Information Technology",
			Specialization:   "هندسة البرمجيات",
			SpecializationEn: "Software Engineering",
			CollegeID:        "CSIT",
			BatchNumber:      "26",
		},
		{
			ID:               "ENG_26",
			Name:             "الدفعة 26 - الهندسة الكهربائية",
			Faculty:          "كلية الهندسة",
			FacultyEn:        "Faculty of Engineering",
			Specialization:   "الهندسة الكهربائية",
			SpecializationEn: "Electrical Engineering",
			CollegeID:        "ENG",
			BatchNumber:      "26",
		},
		{
			ID:               "MED_25",
			Name:             "الدفعة 25 - الطب العام",
			Faculty:          "كلية الطب",
			FacultyEn:        "Faculty of Medicine",
			Specialization:   "الطب والجراحة",
			SpecializationEn: "Medicine & Surgery",
			CollegeID:        "MED",
			BatchNumber:      "25",
		},
	}
	for _, b := range batches {
		if err := db.Save(&b).Error; err != nil {
			return fmt.Errorf("seed batch %s: %w", b.ID, err)
		}
	}

	// 3. Admin Users (3333 / 0000 demo, 3001 / 1234 non-demo)
	admins := []User{
		{
			ID:           "3333",
			FullName:     "إدارة الجامعة",
			FullNameEn:   "University Administration",
			PasswordHash: hashedPassword,
			Email:        "admin@karary.edu.sd",
			Phone:        "+249 11 000 0000",
			Department:   "University Administration",
			UniversityID: "KU",
			CollegeID:    "CSIT",
			Role:         security.RoleAdmin,
			Permissions:  []string{"*"},
			IsActive:     true,
		},
		{
			ID:           "3001",
			FullName:     "مسؤول النظام",
			FullNameEn:   "System Administrator",
			PasswordHash: nonDemoHash,
			Email:        "sysadmin@karary.edu.sd",
			Phone:        "+249 11 000 3001",
			Department:   "University Administration",
			UniversityID: "KU",
			CollegeID:    "CSIT",
			Role:         security.RoleAdmin,
			Permissions:  []string{"*"},
			IsActive:     true,
		},
	}
	for _, a := range admins {
		if err := db.Save(&a).Error; err != nil {
			return fmt.Errorf("seed admin %s: %w", a.ID, err)
		}
		if err := db.Model(&User{}).Where("id = ?", a.ID).Update("is_active", a.IsActive).Error; err != nil {
			return fmt.Errorf("seed admin active %s: %w", a.ID, err)
		}
	}

	// 4. Professors
	professors := []struct {
		user User
		prof Professor
	}{
		{
			user: User{
				ID: "2001", FullName: "د. سامي الفاتح أحمد", FullNameEn: "Dr. Sami Elfateh Ahmed",
				PasswordHash: nonDemoHash, Phone: "+249 91 555 2001", Email: "sami.elfateh@karary.edu.sd",
				Department: "Department of Software Engineering", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleProfessor, Permissions: []string{}, IsActive: true,
			},
			prof: Professor{
				ID: "2001", Title: "Associate Professor", TitleAr: "أستاذ مشارك",
				CollegeID: "CSIT", OfficeLocation: "Building B, Room 210", OfficeLocationAr: "مبنى ب، مكتب 210",
				OfficeHours: "Mon & Wed: 10:00 - 12:00", OfficeHoursAr: "الاثنين والأربعاء: 10:00 - 12:00",
			},
		},
		{
			user: User{
				ID: "2222", FullName: "أ.د. طارق حسن عثمان", FullNameEn: "Prof. Dr. Tarig Hassan Osman",
				PasswordHash: hashedPassword, Phone: "+249 91 876 5432", Email: "tarig.hassan@karary.edu.sd",
				Department: "Department of Software Engineering", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleProfessor, Permissions: []string{}, IsActive: true,
			},
			prof: Professor{
				ID: "2222", Title: "Professor & Head of Department", TitleAr: "أستاذ دكتور",
				CollegeID: "CSIT", OfficeLocation: "Building B, Room 204", OfficeLocationAr: "مبنى ب، مكتب 204",
				OfficeHours: "Sun & Tue: 10:00 - 12:00", OfficeHoursAr: "الأحد والثلاثاء: 10:00 - 12:00",
			},
		},
		{
			user: User{
				ID: "2223", FullName: "د. هدى الأمين", FullNameEn: "Dr. Huda Elamin",
				PasswordHash: hashedPassword, Phone: "+249 91 222 3344", Email: "huda.alamin@karary.edu.sd",
				Department: "Department of Computer Science", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleProfessor, Permissions: []string{}, IsActive: true,
			},
			prof: Professor{
				ID: "2223", Title: "Assistant Professor", TitleAr: "دكتورة",
				CollegeID: "CSIT", OfficeLocation: "Building B, Room 108", OfficeLocationAr: "مبنى ب، مكتب 108",
				OfficeHours: "Mon & Wed: 11:00 - 13:00", OfficeHoursAr: "الاثنين والأربعاء: 11:00 - 13:00",
			},
		},
		{
			user: User{
				ID: "2224", FullName: "م. كمال يوسف", FullNameEn: "Eng. Kamal Yousef",
				PasswordHash: hashedPassword, Phone: "+249 91 333 4455", Email: "kamal.yousef@karary.edu.sd",
				Department: "Department of Electrical Engineering", UniversityID: "KU", CollegeID: "ENG",
				Role: security.RoleProfessor, Permissions: []string{}, IsActive: true,
			},
			prof: Professor{
				ID: "2224", Title: "Lecturer", TitleAr: "محاضر",
				CollegeID: "ENG", OfficeLocation: "Engineering Hall 12", OfficeLocationAr: "مبنى الهندسة، مكتب 12",
				OfficeHours: "Tue & Thu: 09:00 - 11:00", OfficeHoursAr: "الثلاثاء والخميس: 09:00 - 11:00",
			},
		},
	}
	for _, item := range professors {
		if err := db.Save(&item.user).Error; err != nil {
			return fmt.Errorf("seed prof user %s: %w", item.user.ID, err)
		}
		if err := db.Model(&User{}).Where("id = ?", item.user.ID).Update("is_active", item.user.IsActive).Error; err != nil {
			return fmt.Errorf("seed prof active %s: %w", item.user.ID, err)
		}
		if err := db.Save(&item.prof).Error; err != nil {
			return fmt.Errorf("seed prof %s: %w", item.prof.ID, err)
		}
	}

	// 5. Students
	students := []struct {
		user User
		stu  Student
	}{
		{
			user: User{
				ID: "1001", FullName: "خالد عبد الله محمد", FullNameEn: "Khalid Abdullah Mohamed",
				PasswordHash: nonDemoHash, Phone: "+249 91 555 1001", Email: "khalid.abdullah@karary.edu.sd",
				Department: "Software Engineering", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleStudent, Permissions: []string{}, IsActive: true,
			},
			stu: Student{
				ID: "1001", FullName: "خالد عبد الله محمد", BatchID: "CSIT_28", CollegeID: "CSIT", BatchNumber: "28",
				GPA: "3.78", AcademicStanding: "Excellent", StandingAr: "ممتاز",
				Advisor: "Prof. Dr. Tarig Hassan Osman", AdvisorAr: "أ.د. طارق حسن عثمان",
				Level: "Level 3 - Semester 5", CreditsCompleted: 69,
			},
		},
		{
			user: User{
				ID: "1002", FullName: "نور الهدى علي", FullNameEn: "Noor Alhuda Ali",
				PasswordHash: nonDemoHash, Phone: "+249 91 555 1002", Email: "noor.ali@karary.edu.sd",
				Department: "Software Engineering", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleStudent, Permissions: []string{}, IsActive: true,
			},
			stu: Student{
				ID: "1002", FullName: "نور الهدى علي", BatchID: "CSIT_26", CollegeID: "CSIT", BatchNumber: "26",
				GPA: "3.65", AcademicStanding: "Very Good", StandingAr: "جيد جداً",
				Advisor: "Dr. Sami Elfateh Ahmed", AdvisorAr: "د. سامي الفاتح أحمد",
				Level: "Level 4 - Semester 7", CreditsCompleted: 96,
			},
		},
		{
			user: User{
				ID: "1111", FullName: "أحمد محمد عثمان", FullNameEn: "Ahmed Mohamed Osman",
				PasswordHash: hashedPassword, Phone: "+249 91 234 5678", Email: "ahmed.mohamed@karary.edu.sd",
				Department: "Software Engineering", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleStudent, Permissions: []string{}, IsActive: true,
			},
			stu: Student{
				ID: "1111", FullName: "أحمد محمد عثمان", BatchID: "CSIT_28", CollegeID: "CSIT", BatchNumber: "28",
				GPA: "3.84", AcademicStanding: "Excellent", StandingAr: "ممتاز",
				Advisor: "Prof. Dr. Tarig Hassan Osman", AdvisorAr: "أ.د. طارق حسن عثمان",
				Level: "Level 3 - Semester 5", CreditsCompleted: 69,
			},
		},
		{
			user: User{
				ID: "1112", FullName: "مريم عبد الرحمن", FullNameEn: "Mariam Abdelrahman",
				PasswordHash: hashedPassword, Phone: "+249 91 445 6677", Email: "mariam.abdelrahman@karary.edu.sd",
				Department: "Software Engineering", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleStudent, Permissions: []string{}, IsActive: true,
			},
			stu: Student{
				ID: "1112", FullName: "مريم عبد الرحمن", BatchID: "CSIT_28", CollegeID: "CSIT", BatchNumber: "28",
				GPA: "3.91", AcademicStanding: "Excellent", StandingAr: "ممتاز",
				Advisor: "Prof. Dr. Tarig Hassan Osman", AdvisorAr: "أ.د. طارق حسن عثمان",
				Level: "Level 3 - Semester 5", CreditsCompleted: 69,
			},
		},
		{
			user: User{
				ID: "1113", FullName: "يوسف إبراهيم", FullNameEn: "Yousef Ibrahim",
				PasswordHash: hashedPassword, Phone: "+249 91 556 7788", Email: "yousef.ibrahim@karary.edu.sd",
				Department: "Computer Science", UniversityID: "KU", CollegeID: "CSIT",
				Role: security.RoleStudent, Permissions: []string{}, IsActive: true,
			},
			stu: Student{
				ID: "1113", FullName: "يوسف إبراهيم", BatchID: "CSIT_27", CollegeID: "CSIT", BatchNumber: "27",
				GPA: "3.60", AcademicStanding: "Very Good", StandingAr: "جيد جداً",
				Level: "Level 4 - Semester 7", CreditsCompleted: 98,
			},
		},
		{
			user: User{
				ID: "1114", FullName: "سارة الطيب", FullNameEn: "Sara Eltayeb",
				PasswordHash: hashedPassword, Phone: "+249 91 667 8899", Email: "sara.eltayeb@karary.edu.sd",
				Department: "Electrical Engineering", UniversityID: "KU", CollegeID: "ENG",
				Role: security.RoleStudent, Permissions: []string{}, IsActive: false,
			},
			stu: Student{
				ID: "1114", FullName: "سارة الطيب", BatchID: "ENG_26", CollegeID: "ENG", BatchNumber: "26",
				GPA: "3.20", AcademicStanding: "Good", StandingAr: "جيد",
				Level: "Level 4 - Semester 7", CreditsCompleted: 95,
			},
		},
		{
			user: User{
				ID: "1115", FullName: "عمر خالد", FullNameEn: "Omar Khalid",
				PasswordHash: hashedPassword, Phone: "+249 91 778 9900", Email: "omar.khalid@karary.edu.sd",
				Department: "Medicine & Surgery", UniversityID: "KU", CollegeID: "MED",
				Role: security.RoleStudent, Permissions: []string{}, IsActive: true,
			},
			stu: Student{
				ID: "1115", FullName: "عمر خالد", BatchID: "MED_25", CollegeID: "MED", BatchNumber: "25",
				GPA: "3.75", AcademicStanding: "Very Good", StandingAr: "جيد جداً",
				Level: "Level 5 - Semester 9", CreditsCompleted: 132,
			},
		},
	}
	for _, item := range students {
		if err := db.Save(&item.user).Error; err != nil {
			return fmt.Errorf("seed student user %s: %w", item.user.ID, err)
		}
		if err := db.Model(&User{}).Where("id = ?", item.user.ID).Update("is_active", item.user.IsActive).Error; err != nil {
			return fmt.Errorf("seed student active %s: %w", item.user.ID, err)
		}
		if err := db.Save(&item.stu).Error; err != nil {
			return fmt.Errorf("seed student %s: %w", item.stu.ID, err)
		}
	}

	// 6. Courses
	courses := []Courses{
		{
			ID: "course_cs301", Course_Code: "CS301", Course_Name: "Operating Systems", CourseNameAr: "أنظمة التشغيل",
			Course_Credits: 4, Course_Type: "Core", Level: "Level 3", Semester: "Semester 5 (Fall 2026)",
			AccentColor: "#0D8140", Progress: 0.65,
			Discrption: "In-depth study of modern operating system principles: process concurrency, threads, CPU scheduling algorithms, memory virtualization, paging, file systems, and Linux kernel programming.",
		},
		{
			ID: "course_cs302", Course_Code: "CS302", Course_Name: "Database Systems II", CourseNameAr: "أنظمة قواعد البيانات 2",
			Course_Credits: 3, Course_Type: "Core", Level: "Level 3", Semester: "Semester 5 (Fall 2026)",
			AccentColor: "#1565C0", Progress: 0.72,
			Discrption: "Advanced query optimization engines, index structures (B+ trees, LSM-trees), transaction processing, write-ahead logging (WAL), ACID guarantees, and distributed multi-master consensus.",
		},
		{
			ID: "course_cs303", Course_Code: "CS303", Course_Name: "Computer Networks", CourseNameAr: "شبكات الحاسوب",
			Course_Credits: 3, Course_Type: "Core", Level: "Level 3", Semester: "Semester 5 (Fall 2026)",
			AccentColor: "#E65100", Progress: 0.58,
			Discrption: "Network architectures, layered protocols, TCP/IP stack, socket programming, routing protocols (OSPF, BGP), and packet inspection using Wireshark.",
		},
		{
			ID: "course_cs304", Course_Code: "CS304", Course_Name: "Software Engineering", CourseNameAr: "هندسة البرمجيات",
			Course_Credits: 3, Course_Type: "Core", Level: "Level 3", Semester: "Semester 5 (Fall 2026)",
			AccentColor: "#6A1B9A", Progress: 0.80,
			Discrption: "Software lifecycle models, Agile Scrum, requirements engineering, architectural patterns, Domain-Driven Design (DDD), CI/CD pipelines, and software quality assurance.",
		},
		{
			ID: "course_cs305", Course_Code: "CS305", Course_Name: "Artificial Intelligence & Machine Learning", CourseNameAr: "الذكاء الاصطناعي وتعلم الآلة",
			Course_Credits: 3, Course_Type: "Elective", Level: "Level 3", Semester: "Semester 5 (Fall 2026)",
			AccentColor: "#00838F", Progress: 0.45,
			Discrption: "Problem solving by search (A*, Minimax), knowledge representation, probabilistic reasoning, machine learning foundations, supervised learning, neural networks, and computer vision.",
		},
		{
			ID: "course_cs306", Course_Code: "CS306", Course_Name: "Mobile Application Development", CourseNameAr: "تطوير تطبيقات الموبايل",
			Course_Credits: 3, Course_Type: "Core", Level: "Level 4", Semester: "Semester 5 (Fall 2026)",
			AccentColor: "#2E7D32", Progress: 0.90,
			Discrption: "Cross-platform mobile & web engineering. Clean Architecture, asynchronous streams, persistent storage, REST API consumption, localization (Arabic/English), and responsive design.",
		},
	}
	for _, c := range courses {
		if err := db.Save(&c).Error; err != nil {
			return fmt.Errorf("seed course %s: %w", c.ID, err)
		}
	}

	// 7. Weekly Schedule
	schedules := []Schedule{
		{ID: "sch_sun_1", Course_ID: "course_cs301", BatchID: "CSIT_28", Professor_id: "2222", Professor_Name: "Prof. Dr. Tarig Hassan", DayOfWeek: 0, Period: 1, Hall: "Hall C1 (Amphitheater)", GroupName: "Batch 28 - Section A"},
		{ID: "sch_sun_2", Course_ID: "course_cs304", BatchID: "CSIT_28", Professor_id: "2222", Professor_Name: "Prof. Dr. Tarig Hassan", DayOfWeek: 0, Period: 2, Hall: "Hall B1", GroupName: "Batch 28 - All Sections"},
		{ID: "sch_mon_1", Course_ID: "course_cs305", BatchID: "CSIT_28", Professor_id: "2223", Professor_Name: "Dr. Huda Elamin", DayOfWeek: 1, Period: 1, Hall: "Hall A1", GroupName: "Batch 28 - Section A"},
		{ID: "sch_mon_2", Course_ID: "course_cs302", BatchID: "CSIT_28", Professor_id: "2222", Professor_Name: "Prof. Dr. Tarig Hassan", DayOfWeek: 1, Period: 2, Hall: "Hall A2", GroupName: "Batch 28 - Section A & B"},
		{ID: "sch_tue_1", Course_ID: "course_cs301", BatchID: "CSIT_28", Professor_id: "2222", Professor_Name: "Prof. Dr. Tarig Hassan", DayOfWeek: 2, Period: 1, Hall: "Hall C1 (Amphitheater)", GroupName: "Batch 28 - Section A"},
		{ID: "sch_tue_2", Course_ID: "course_cs303", BatchID: "CSIT_28", Professor_id: "2223", Professor_Name: "Dr. Huda Elamin", DayOfWeek: 2, Period: 3, Hall: "Lab 3 (Networking Lab)", GroupName: "Batch 28 - Lab Group 1"},
		{ID: "sch_wed_1", Course_ID: "course_cs306", BatchID: "CSIT_28", Professor_id: "2222", Professor_Name: "Prof. Dr. Tarig Hassan", DayOfWeek: 3, Period: 1, Hall: "Lab 2 (Mobile Lab)", GroupName: "Batch 28 - Section A"},
		{ID: "sch_wed_2", Course_ID: "course_cs302", BatchID: "CSIT_28", Professor_id: "2222", Professor_Name: "Prof. Dr. Tarig Hassan", DayOfWeek: 3, Period: 2, Hall: "Lab 1 (Database Lab)", GroupName: "Batch 28 - Lab Group 2"},
		{ID: "sch_thu_1", Course_ID: "course_cs304", BatchID: "CSIT_28", Professor_id: "2222", Professor_Name: "Prof. Dr. Tarig Hassan", DayOfWeek: 4, Period: 1, Hall: "Hall B1", GroupName: "Batch 28 - All Sections"},
		{ID: "sch_thu_2", Course_ID: "course_cs303", BatchID: "CSIT_28", Professor_id: "2223", Professor_Name: "Dr. Huda Elamin", DayOfWeek: 4, Period: 2, Hall: "Hall A2", GroupName: "Batch 28 - Section B"},
		{ID: "sch_p2001_1", Course_ID: "course_cs301", BatchID: "CSIT_26", Professor_id: "2001", Professor_Name: "Dr. Sami Elfateh Ahmed", DayOfWeek: 0, Period: 3, Hall: "Hall C2", GroupName: "Batch 26 - Section A"},
		{ID: "sch_p2001_2", Course_ID: "course_cs302", BatchID: "CSIT_26", Professor_id: "2001", Professor_Name: "Dr. Sami Elfateh Ahmed", DayOfWeek: 1, Period: 3, Hall: "Hall A3", GroupName: "Batch 26 - Section A"},
		{ID: "sch_p2001_3", Course_ID: "course_cs304", BatchID: "CSIT_26", Professor_id: "2001", Professor_Name: "Dr. Sami Elfateh Ahmed", DayOfWeek: 2, Period: 2, Hall: "Hall B2", GroupName: "Batch 26 - Section A"},
		{ID: "sch_p2001_4", Course_ID: "course_cs306", BatchID: "CSIT_26", Professor_id: "2001", Professor_Name: "Dr. Sami Elfateh Ahmed", DayOfWeek: 3, Period: 3, Hall: "Lab 2 (Mobile Lab)", GroupName: "Batch 26 - Section A"},
	}
	for _, s := range schedules {
		if err := db.Save(&s).Error; err != nil {
			return fmt.Errorf("seed schedule %s: %w", s.ID, err)
		}
	}

	// 8. Course Materials
	materials := []Course_Materials{
		{ID: "mat_cs301_1", Course_ID: "course_cs301", Title: "Lecture 1: OS Architectures & Dual-Mode Operation", Category: "Lectures", FileName: "os_lec1.pdf", FileKey: "seed/os_lec1.pdf", FileType: "pdf", FileSize: 3565158, Status: "completed", UploadedBy: "2222", HelpsWith: "Introduction, kernel vs user mode, system calls", HelpsWithAr: "مقدمة معمارية نظم التشغيل وأنماط العمل واستدعاءات النواة", CreatedAt: time.Date(2026, 9, 15, 9, 0, 0, 0, time.UTC)},
		{ID: "mat_cs301_2", Course_ID: "course_cs301", Title: "Lecture 2: Processes, Thread Pools & Concurrency", Category: "Lectures", FileName: "os_lec2.pdf", FileKey: "seed/os_lec2.pdf", FileType: "pdf", FileSize: 4299161, Status: "completed", UploadedBy: "2222", HelpsWith: "Process control blocks, context switching, pthreads", HelpsWithAr: "هياكل العمليات والتحويل السياقي والخيوط المتزامنة", CreatedAt: time.Date(2026, 9, 22, 9, 0, 0, 0, time.UTC)},
		{ID: "mat_cs301_3", Course_ID: "course_cs301", Title: "Lab Manual: Linux System Calls & Kernel Modules", Category: "Labs", FileName: "os_lab1.pdf", FileKey: "seed/os_lab1.pdf", FileType: "pdf", FileSize: 5452595, Status: "completed", UploadedBy: "2222", HelpsWith: "C/C++ POSIX APIs, fork(), exec(), waitpid() practicals", HelpsWithAr: "دليل التجارب المعملية لاستدعاءات لينكس ونماذج النواة", CreatedAt: time.Date(2026, 10, 10, 9, 0, 0, 0, time.UTC)},
		{ID: "mat_cs302_1", Course_ID: "course_cs302", Title: "Lecture 1: Query Execution Plans & Relational Algebra", Category: "Lectures", FileName: "db2_lec1.pdf", FileKey: "seed/db2_lec1.pdf", FileType: "pdf", FileSize: 3250585, Status: "completed", UploadedBy: "2222", HelpsWith: "Cost-based optimizers, join algorithms", CreatedAt: time.Date(2026, 9, 18, 9, 0, 0, 0, time.UTC)},
		{ID: "mat_cs302_2", Course_ID: "course_cs302", Title: "Lab Guide: PostgreSQL Query Profiling & EXPLAIN ANALYZE", Category: "Labs", FileName: "db2_lab1.pdf", FileKey: "seed/db2_lab1.pdf", FileType: "pdf", FileSize: 3984588, Status: "completed", UploadedBy: "2222", HelpsWith: "Practical PostgreSQL indexing", CreatedAt: time.Date(2026, 10, 8, 9, 0, 0, 0, time.UTC)},
		{ID: "mat_cs303_1", Course_ID: "course_cs303", Title: "Module 1: The Internet & OSI 7-Layer Architecture", Category: "Lectures", FileName: "net_mod1.pdf", FileKey: "seed/net_mod1.pdf", FileType: "pdf", FileSize: 4718592, Status: "completed", UploadedBy: "2223", HelpsWith: "Packet switching, physical & data link layer concepts", CreatedAt: time.Date(2026, 9, 14, 9, 0, 0, 0, time.UTC)},
		{ID: "mat_cs304_1", Course_ID: "course_cs304", Title: "Lecture 1: Agile Methodologies & Scrum Ceremonies", Category: "Lectures", FileName: "se_lec1.pptx", FileKey: "seed/se_lec1.pptx", FileType: "pptx", FileSize: 6501171, Status: "completed", UploadedBy: "2222", HelpsWith: "Sprint planning, user stories, retrospectives", CreatedAt: time.Date(2026, 9, 17, 9, 0, 0, 0, time.UTC)},
		{ID: "mat_cs306_1", Course_ID: "course_cs306", Title: "Module 1: React MUI Architecture & Design Tokens", Category: "References", FileName: "mob_mod1.pdf", FileKey: "seed/mob_mod1.pdf", FileType: "pdf", FileSize: 5347737, Status: "completed", UploadedBy: "2222", HelpsWith: "Component trees, state hooks, RTL standards", CreatedAt: time.Date(2026, 9, 16, 9, 0, 0, 0, time.UTC)},
	}
	for _, m := range materials {
		if err := db.Save(&m).Error; err != nil {
			return fmt.Errorf("seed material %s: %w", m.ID, err)
		}
	}

	// 9. Helping Resources
	helping := []HelpingResource{
		{ID: "hr_cs301_1", CourseID: "course_cs301", Title: "MIT 6.828: Operating System Engineering", TitleAr: "جامعة MIT: هندسة وتصميم نظم التشغيل", Type: "youtube", URL: "https://www.youtube.com/playlist?list=PLfjdvB25zXn43q8RCEjK4f8e65_HqV-1S", Provider: "YouTube • MIT OpenCourseWare", ProviderAr: "يوتيوب • كورسات MIT المفتوحة", DurationOrMeta: "24 Lectures • Video Series", HelpsWith: "Deep conceptual understanding of kernels & virtual memory", HelpsWithAr: "فهم عميق لبناء النواة وإدارة الذاكرة الافتراضية"},
		{ID: "hr_cs301_2", CourseID: "course_cs301", Title: "Operating Systems: Three Easy Pieces (OSTEP Book)", TitleAr: "كتاب نظم التشغيل: ثلاث قطع يسيرة (OSTEP)", Type: "web", URL: "https://pages.cs.wisc.edu/~remzi/OSTEP/", Provider: "University of Wisconsin-Madison", ProviderAr: "جامعة ويسكونسن ماديسون", DurationOrMeta: "Full Free Textbook & Homework Code", HelpsWith: "Best textbook with virtualization, concurrency, and persistence"},
		{ID: "hr_cs302_1", CourseID: "course_cs302", Title: "CMU 15-445/645: Database Systems (Andy Pavlo)", TitleAr: "جامعة كارنيجي ميلون: هندسة قواعد البيانات المتقدمة", Type: "youtube", URL: "https://www.youtube.com/playlist?list=PLSE8ODhjZXjbohkNBWQs_otTrBTrjyohi", Provider: "YouTube • Carnegie Mellon University", DurationOrMeta: "27 Lectures • Full Semester Course", HelpsWith: "State-of-the-art database internal storage & execution engines"},
		{ID: "hr_cs303_1", CourseID: "course_cs303", Title: "Computer Networks: A Systems Approach", TitleAr: "شبكات الحاسوب: مدخل هندسة النظم", Type: "web", URL: "https://book.systemsapproach.org/", Provider: "Systems Approach", DurationOrMeta: "Open Source Living Textbook", HelpsWith: "Clear diagrams of packet headers and congestion control"},
		{ID: "hr_cs304_1", CourseID: "course_cs304", Title: "Clean Architecture by Robert C. Martin", TitleAr: "المعمارية النظيفة - روبرت مارتن", Type: "docs", URL: "https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html", Provider: "The Clean Code Blog", DurationOrMeta: "Standard Reference", HelpsWith: "Decoupling domain business rules from UI and framework logic"},
		{ID: "hr_cs306_1", CourseID: "course_cs306", Title: "Material UI & RTL Best Practices", TitleAr: "توثيق واجهات Material UI ودعم RTL", Type: "docs", URL: "https://mui.com/material-ui/guides/right-to-left/", Provider: "MUI Documentation", DurationOrMeta: "Official Documentation & Guides", HelpsWith: "Best practices for RTL Arabic layouts and responsive design"},
	}
	for _, h := range helping {
		if err := db.Save(&h).Error; err != nil {
			return fmt.Errorf("seed helping resource %s: %w", h.ID, err)
		}
	}

	// 10. Assignments
	now := time.Now()
	assignments := []Course_Assignments{
		{
			ID: "task_cs301_1", Course_ID: "course_cs301", BatchID: "CSIT_28",
			Assignment_Name: "Kernel Process Scheduler Simulation (C++)",
			Credits:         4, Priority: "high", Color: "#0D8140", IsProject: true, Status: "inProgress", Progress: 0.4,
			Deadline:    now.Add(6 * 24 * time.Hour),
			Description: "Implement a preemptive priority scheduling simulator in C++ with multi-level feedback queues. Measure average turnaround time and waiting time across 50 simulated workloads.",
			Checklist: []ChecklistItem{
				{ID: "c1", Text: "Parse workload trace file with process arrival times", Completed: true},
				{ID: "c2", Text: "Implement Round Robin with dynamic time-slice", Completed: true},
				{ID: "c3", Text: "Implement Multi-Level Feedback Queue with starvation prevention", Completed: false},
				{ID: "c4", Text: "Plot turnaround vs waiting time charts in Python/Matplotlib", Completed: false},
			},
			Attachments: []AttachmentItem{
				{Name: "workload_trace_sample.csv", Size: "240 KB"},
				{Name: "project_rubric_specification.pdf", Size: "1.4 MB"},
			},
		},
		{
			ID: "task_cs302_1", Course_ID: "course_cs302", BatchID: "CSIT_28",
			Assignment_Name: "B+ Tree Index Implementation & Benchmark",
			Credits:         3, Priority: "high", Color: "#1565C0", IsProject: false, Status: "inProgress", Progress: 0.5,
			Deadline:    now.Add(12 * 24 * time.Hour),
			Description: "Build an in-memory B+ Tree index with leaf node linked lists, supporting concurrent insert, search, range scans, and node splitting.",
			Checklist: []ChecklistItem{
				{ID: "c201", Text: "Implement internal & leaf node structures", Completed: true},
				{ID: "c202", Text: "Implement search and range iterator", Completed: true},
				{ID: "c203", Text: "Implement split operation on full leaf", Completed: false},
			},
			Attachments: []AttachmentItem{{Name: "b_tree_starter_pack.zip", Size: "3.1 MB"}},
		},
		{
			ID: "task_cs303_1", Course_ID: "course_cs303", BatchID: "CSIT_28",
			Assignment_Name: "Socket Programming: Multi-threaded HTTP Server in Python",
			Credits:         3, Priority: "high", Color: "#E65100", IsProject: false, Status: "completed", Progress: 1.0,
			Deadline:    now.Add(2 * 24 * time.Hour),
			Description: "Develop a multi-threaded HTTP/1.1 server using raw TCP sockets that serves static files, handles HTTP GET/POST, and sets appropriate MIME types.",
			Checklist: []ChecklistItem{
				{ID: "c301", Text: "Set up TCP listener socket and thread pool", Completed: true},
				{ID: "c302", Text: "Parse HTTP request line and headers", Completed: true},
				{ID: "c303", Text: "Send 200 OK with correct Content-Type", Completed: true},
			},
			Attachments: []AttachmentItem{{Name: "lab_spec_http_server.pdf", Size: "850 KB"}},
		},
		{
			ID: "task_cs304_1", Course_ID: "course_cs304", BatchID: "CSIT_28",
			Assignment_Name: "SRS Document & UML Architecture Specification",
			Credits:         3, Priority: "medium", Color: "#6A1B9A", IsProject: true, Status: "inProgress", Progress: 0.5,
			Deadline:    now.Add(9 * 24 * time.Hour),
			Description: "Write an IEEE 830 compliant Software Requirements Specification (SRS) for the Karary Hall Management system, complete with Use Case, Sequence, and Class diagrams.",
			Checklist: []ChecklistItem{
				{ID: "c401", Text: "Document Functional & Non-Functional requirements", Completed: true},
				{ID: "c402", Text: "Draw System Use Case Diagram in PlantUML", Completed: true},
				{ID: "c403", Text: "Draw Database ERD and Schema Mappings", Completed: false},
			},
			Attachments: []AttachmentItem{{Name: "ieee_830_template.docx", Size: "520 KB"}},
		},
	}
	for _, a := range assignments {
		if err := db.Save(&a).Error; err != nil {
			return fmt.Errorf("seed assignment %s: %w", a.ID, err)
		}
	}

	// 11. Submissions
	gradedAt := now.Add(-24 * time.Hour)
	submissions := []Submission{
		{
			ID: "sub_101", AssignmentID: "task_cs301_1", CourseID: "course_cs301", StudentID: "1111",
			FileName: "kernel_scheduler_1111.zip", FileSize: "4.2 MB",
			Notes:    "Implemented dynamic time-quantum MLFQ and benchmarked against Linux CFS.",
			IsGraded: false, MaxScore: "100", SubmittedAt: now.Add(-48 * time.Hour),
		},
		{
			ID: "sub_102", AssignmentID: "task_cs301_1", CourseID: "course_cs301", StudentID: "1112",
			FileName: "scheduler_mariam_1112.cpp", FileSize: "1.8 MB",
			Notes:    "Completed standard Round Robin queue with unit test suite.",
			IsGraded: true, Grade: "95", Feedback: "Excellent code architecture, thorough test suite, and clear comments.",
			MaxScore: "100", SubmittedAt: now.Add(-72 * time.Hour), GradedAt: &gradedAt,
		},
		{
			ID: "sub_103", AssignmentID: "task_cs302_1", CourseID: "course_cs302", StudentID: "1111",
			FileName: "b_tree_ahmed.zip", FileSize: "3.5 MB",
			Notes:    "Supports concurrent reader threads via read-write locks.",
			IsGraded: false, MaxScore: "100", SubmittedAt: now.Add(-36 * time.Hour),
		},
		{
			ID: "sub_104", AssignmentID: "task_cs304_1", CourseID: "course_cs304", StudentID: "1112",
			FileName: "srs_mariam_1112.pdf", FileSize: "2.1 MB",
			Notes:    "IEEE 830 compliant document with comprehensive sequence diagrams.",
			IsGraded: true, Grade: "89", Feedback: "Good use case models. Non-functional security section could be more detailed.",
			MaxScore: "100", SubmittedAt: now.Add(-96 * time.Hour), GradedAt: &gradedAt,
		},
	}
	for _, s := range submissions {
		if err := db.Save(&s).Error; err != nil {
			return fmt.Errorf("seed submission %s: %w", s.ID, err)
		}
	}

	// 12. Library Items
	libraryItems := []LibraryItem{
		{ID: "lib_001", Category: "books", Title: "Introduction to Algorithms", Author: "Thomas H. Cormen et al.", Year: 2022, Language: "en", Format: "PDF", URL: "https://example.com/library/algorithms.pdf", CreatedAt: now.Add(-10 * 24 * time.Hour)},
		{ID: "lib_002", Category: "books", Title: "أساسيات قواعد البيانات", TitleAr: "أساسيات قواعد البيانات", Author: "د. محمد الأمين", Year: 2020, Language: "ar", Format: "PDF", URL: "https://example.com/library/db-basics.pdf", CreatedAt: now.Add(-9 * 24 * time.Hour)},
		{ID: "lib_003", Category: "books", Title: "Operating System Concepts", Author: "Silberschatz, Galvin, Gagne", Year: 2018, Language: "en", Format: "PDF", URL: "https://example.com/library/os-concepts.pdf", CreatedAt: now.Add(-8 * 24 * time.Hour)},
		{ID: "lib_004", Category: "exams", Title: "Operating Systems — Final Exam", TitleAr: "أنظمة التشغيل — امتحان نهائي", Author: "Department of CS", Year: 2024, Language: "en", Format: "PDF", URL: "https://example.com/library/os-final-2024.pdf", CreatedAt: now.Add(-7 * 24 * time.Hour)},
		{ID: "lib_005", Category: "exams", Title: "Computer Networks — Midterm", TitleAr: "شبكات الحاسوب — امتحان منتصف الفصل", Author: "Department of CS", Year: 2025, Language: "en", Format: "PDF", URL: "https://example.com/library/net-mid-2025.pdf", CreatedAt: now.Add(-6 * 24 * time.Hour)},
		{ID: "lib_006", Category: "research", Title: "Transformers for Low-Resource Arabic NLP", Author: "NLP Research Group", Year: 2024, Language: "en", Format: "PDF", URL: "https://example.com/library/arabic-nlp.pdf", CreatedAt: now.Add(-5 * 24 * time.Hour)},
		{ID: "lib_007", Category: "research", Title: "Data Structures in Practice", TitleAr: "هياكل البيانات عملياً", Author: "Research Group", Year: 2023, Language: "en", Format: "PDF", URL: "https://example.com/library/ds-practice.pdf", CreatedAt: now.Add(-4 * 24 * time.Hour)},
		{ID: "lib_008", Category: "videos", Title: "SQL Joins Explained", TitleAr: "شرح أنواع الـ JOIN في SQL", Author: "Video series", Year: 2024, Language: "en", Format: "Video", URL: "https://example.com/library/sql-joins", CreatedAt: now.Add(-3 * 24 * time.Hour)},
		{ID: "lib_009", Category: "references", Title: "MDN Web Docs — JavaScript", TitleAr: "توثيق MDN لجافاسكريبت", Author: "Mozilla", Year: 2025, Language: "en", Format: "Link", URL: "https://developer.mozilla.org/", CreatedAt: now.Add(-2 * 24 * time.Hour)},
		{ID: "lib_010", Category: "references", Title: "دليل الكتابة الأكاديمية", TitleAr: "دليل الكتابة الأكاديمية", Author: "مركز الكتابة", Year: 2021, Language: "ar", Format: "PDF", URL: "https://example.com/library/academic-writing.pdf", CreatedAt: now.Add(-1 * 24 * time.Hour)},
	}
	for _, li := range libraryItems {
		if err := db.Save(&li).Error; err != nil {
			return fmt.Errorf("seed library %s: %w", li.ID, err)
		}
	}

	// 13. Announcements
	announcements := []Announcement{
		{
			ID: "ann_1", Scope: "all", Important: true, Author: "Registrar Office",
			Title: "نشر جدول الامتحانات النهائية", TitleEn: "Final exam schedule published",
			Body:      "تم نشر جدول الامتحانات النهائية للفصل الحالي على البوابة. يرجى مراجعة الجدول قبل موعد الامتحانات بأسبوع.",
			BodyEn:    "The final exam schedule for this semester is now available on the portal. Please review it at least one week before exams.",
			CreatedAt: now.Add(-24 * time.Hour), UpdatedAt: now.Add(-24 * time.Hour),
		},
		{
			ID: "ann_2", Scope: "all", Important: false, Author: "University Library",
			Title: "افتتاح المكتبة العامة الجديدة", TitleEn: "New public library now open",
			Body:      "أصبحت المكتبة العامة متاحة لجميع الطلاب عبر البوابة، وتحتوي على كتب ومراجع وامتحانات سابقة.",
			BodyEn:    "The public library is now available to all students through the portal, with books, references and past exams.",
			CreatedAt: now.Add(-72 * time.Hour), UpdatedAt: now.Add(-72 * time.Hour),
		},
		{
			ID: "ann_3", Scope: "college", CollegeID: strPtr("CSIT"), CollegeName: strPtr("كلية علوم الحاسوب وتقانة المعلومات"), CollegeNameEn: strPtr("Faculty of Computer Science & IT"),
			Important: true, Author: "CSIT Faculty",
			Title: "ورشة تدريبية حول الذكاء الاصطناعي", TitleEn: "AI training workshop",
			Body:      "تقيم الكلية ورشة تدريبية حول تطبيقات الذكاء الاصطناعي يوم الخميس في القاعة الكبرى. التسجيل مفتوح لجميع طلاب الكلية.",
			BodyEn:    "The faculty hosts an AI applications workshop on Thursday in the main hall. Registration is open to all faculty students.",
			CreatedAt: now.Add(-48 * time.Hour), UpdatedAt: now.Add(-48 * time.Hour),
		},
		{
			ID: "ann_4", Scope: "batch", CollegeID: strPtr("CSIT"), Batch: strPtr("28"), CollegeName: strPtr("كلية علوم الحاسوب وتقانة المعلومات"), CollegeNameEn: strPtr("Faculty of Computer Science & IT"),
			Important: false, Author: "Student Affairs",
			Title: "اجتماع الدفعة 28 للمشروع الجامعي", TitleEn: "Batch 28 project meeting",
			Body:      "يُعقد اجتماع لطلاب الدفعة 28 لمناقشة مواعيد تسليم مشاريع التخرج يوم السبت الساعة 11 صباحاً.",
			BodyEn:    "Batch 28 students are invited to a meeting on Saturday at 11 AM to discuss graduation project deadlines.",
			CreatedAt: now.Add(-2 * time.Hour), UpdatedAt: now.Add(-2 * time.Hour),
		},
		{
			ID: "ann_5", Scope: "college", CollegeID: strPtr("ENG"), CollegeName: strPtr("كلية الهندسة"), CollegeNameEn: strPtr("Faculty of Engineering"),
			Important: false, Author: "Engineering Faculty",
			Title: "تحديث مواعيد المعامل الهندسية", TitleEn: "Engineering lab schedule update",
			Body:      "تم تعديل مواعيد معامل الهندسة الكهربائية للأسبوع القادم.",
			BodyEn:    "Electrical engineering lab times have changed for next week.",
			CreatedAt: now.Add(-96 * time.Hour), UpdatedAt: now.Add(-96 * time.Hour),
		},
		{
			ID: "ann_6", Scope: "batch", CollegeID: strPtr("CSIT"), Batch: strPtr("27"), CollegeName: strPtr("كلية علوم الحاسوب وتقانة المعلومات"), CollegeNameEn: strPtr("Faculty of Computer Science & IT"),
			Important: false, Author: "Student Affairs",
			Title: "موعد استلام شهادات الدفعة 27", TitleEn: "Batch 27 certificate pickup",
			Body:      "يمكن استلام الشهادات من مكتب شؤون الطلاب ابتداءً من الأحد القادم.",
			BodyEn:    "Certificates can be collected from the student affairs office starting next Sunday.",
			CreatedAt: now.Add(-120 * time.Hour), UpdatedAt: now.Add(-120 * time.Hour),
		},
	}
	for _, a := range announcements {
		if err := db.Save(&a).Error; err != nil {
			return fmt.Errorf("seed announcement %s: %w", a.ID, err)
		}
	}

	return nil
}
