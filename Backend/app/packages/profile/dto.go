package profile

// StudentProfileResponse matches the student profile contract in Frontend & docs.
type StudentProfileResponse struct {
	ID               string `json:"id"`
	FullName         string `json:"fullName"`
	FullNameAr       string `json:"fullNameAr"`
	College          string `json:"college"`
	CollegeAr        string `json:"collegeAr"`
	CollegeID        string `json:"collegeId,omitempty"`
	Major            string `json:"major"`
	MajorAr          string `json:"majorAr"`
	Department       string `json:"department"`
	DepartmentAr     string `json:"departmentAr"`
	Batch            string `json:"batch"`
	BatchAr          string `json:"batchAr"`
	GPA              string `json:"gpa"`
	AcademicStanding string `json:"academicStanding"`
	Standing         string `json:"standing"`
	Advisor          string `json:"advisor"`
	AdvisorAr        string `json:"advisorAr"`
	Email            string `json:"email"`
	Phone            string `json:"phone"`
	Level            string `json:"level"`
	CreditsCompleted int    `json:"creditsCompleted"`
	CurrentCredits   int    `json:"currentCredits"`
}

// ProfessorProfileResponse matches the professor profile contract in Frontend & docs.
type ProfessorProfileResponse struct {
	ID               string `json:"id"`
	FacultyID        string `json:"facultyId"`
	FullName         string `json:"fullName"`
	FullNameAr       string `json:"fullNameAr"`
	Title            string `json:"title"`
	TitleAr          string `json:"titleAr"`
	College          string `json:"college"`
	CollegeAr        string `json:"collegeAr"`
	CollegeID        string `json:"collegeId,omitempty"`
	Department       string `json:"department"`
	DepartmentAr     string `json:"departmentAr"`
	OfficeLocation   string `json:"officeLocation"`
	OfficeLocationAr string `json:"officeLocationAr"`
	OfficeHours      string `json:"officeHours"`
	OfficeHoursAr    string `json:"officeHoursAr"`
	Email            string `json:"email"`
	Phone            string `json:"phone"`
	CoursesCount     int64  `json:"coursesCount"`
	TotalStudents    int64  `json:"totalStudents"`
	PendingReviews   int64  `json:"pendingReviews"`
}

// AdminProfileResponse represents an administrator profile.
type AdminProfileResponse struct {
	ID         string `json:"id"`
	Role       string `json:"role"`
	FullName   string `json:"fullName"`
	FullNameAr string `json:"fullNameAr"`
	Email      string `json:"email"`
}
