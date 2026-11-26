package database

import (
	"time"
)

// College represents a university faculty/college (e.g., CSIT, ENG, MED).
type College struct {
	ID     string `gorm:"primaryKey;type:text"`
	NameAr string `gorm:"not null"`
	NameEn string `gorm:"not null"`
}

// User is the base account for every person in the system.
type User struct {
	ID           string   `gorm:"primaryKey;type:text"`
	FullName     string   `gorm:"default:''"`
	FullNameEn   string   `gorm:"default:''"`
	PasswordHash string   `gorm:"not null"`
	Phone        string   `gorm:"default:''"`
	Email        string   `gorm:"index;default:''"`
	Department   string   `gorm:"default:''"`
	UniversityID string   `gorm:"default:'KU'"`
	CollegeID    string   `gorm:"index;default:''"`
	Role         string   `gorm:"not null;default:''"`
	Permissions  []string `gorm:"serializer:json;type:text;not null;default:'[]'"`
	IsActive     bool     `gorm:"not null"`
	Otp          bool     `gorm:"default:false"`
}

// Batch is an academic cohort within a college (e.g., CSIT_28).
type Batch struct {
	ID               string `gorm:"primaryKey;type:text"`
	Name             string `gorm:"uniqueIndex;not null"`
	Faculty          string `gorm:"not null"`
	FacultyEn        string `gorm:"default:''"`
	Specialization   string `gorm:"type:text"`
	SpecializationEn string `gorm:"type:text;default:''"`
	CollegeID        string `gorm:"index;default:''"`
	BatchNumber      string `gorm:"default:''"`
}

// Student holds the academic profile for a student account.
type Student struct {
	ID               string `gorm:"primaryKey;type:text"`
	User             *User  `gorm:"foreignKey:ID;references:ID"`
	FullName         string `gorm:"not null"`
	BatchID          string `gorm:"type:text;index"`
	Batch            *Batch `gorm:"foreignKey:BatchID;references:ID"`
	CollegeID        string `gorm:"type:text;index;default:''"`
	BatchNumber      string `gorm:"type:text;default:''"`
	GPA              string `gorm:"default:'3.84'"`
	AcademicStanding string `gorm:"default:'Excellent'"`
	StandingAr       string `gorm:"default:'ممتاز'"`
	Advisor          string `gorm:"default:''"`
	AdvisorAr        string `gorm:"default:''"`
	Level            string `gorm:"default:'Level 3 - Semester 5'"`
	CreditsCompleted int    `gorm:"default:0"`
}

// Professor holds the academic profile for a professor account.
type Professor struct {
	ID               string `gorm:"primaryKey;type:text"`
	User             *User  `gorm:"foreignKey:ID;references:ID"`
	Title            string `gorm:"default:''"`
	TitleAr          string `gorm:"default:''"`
	CollegeID        string `gorm:"type:text;index;default:''"`
	OfficeLocation   string `gorm:"default:''"`
	OfficeLocationAr string `gorm:"default:''"`
	OfficeHours      string `gorm:"default:''"`
	OfficeHoursAr    string `gorm:"default:''"`
}

// RefreshToken is a hashed long-lived session token tied to a User.
type RefreshToken struct {
	ID        string    `gorm:"primaryKey;type:text"`
	UserID    string    `gorm:"type:text;index;not null"`
	User      *User     `gorm:"foreignKey:UserID;references:ID"`
	TokenHash string    `gorm:"uniqueIndex;not null"`
	ExpiresAt time.Time `gorm:"not null"`
	Revoked   bool      `gorm:"default:false"`
	CreatedAt time.Time
}

// Schedule stores a recurring weekly class slot — no fixed calendar date.
// DayOfWeek: 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday
// Period:    1 = 08:00–10:00 | 2 = 10:30–12:30 | 3 = 13:00–15:00
type Schedule struct {
	ID             string     `gorm:"primaryKey;type:text"`
	Course_ID      string     `gorm:"type:text;not null;index"`
	BatchID        string     `gorm:"type:text;not null;index;default:''"`
	Professor_id   string     `gorm:"type:text;not null;index;default:''"`
	Professor_Name string     `gorm:"type:text;not null;index;default:''"`
	Course         *Courses   `gorm:"foreignKey:Course_ID;references:ID"`
	Batch          *Batch     `gorm:"foreignKey:BatchID;references:ID"`
	Professor      *Professor `gorm:"foreignKey:Professor_id;references:ID"`
	DayOfWeek      int        `gorm:"not null;default:0"`
	Period         int        `gorm:"not null;default:1"`
	Hall           string     `gorm:"not null"`
	GroupName      string     `gorm:"default:''"`
}

// Courses stores university courses.
type Courses struct {
	ID             string  `gorm:"primaryKey;type:text"`
	Course_Name    string  `gorm:"not null"`
	CourseNameAr   string  `gorm:"default:''"`
	Course_Code    string  `gorm:"not null;index"`
	Course_Credits int     `gorm:"not null"`
	Course_Type    string  `gorm:"not null"`
	Discrption     string  `gorm:"default:''"`
	Level          string  `gorm:"default:'Level 3'"`
	Semester       string  `gorm:"default:'Semester 5 (Fall 2026)'"`
	AccentColor    string  `gorm:"default:'#0D8140'"`
	Progress       float64 `gorm:"default:0.5"`
}

// ChecklistItem represents an assignment checklist item stored as JSON.
type ChecklistItem struct {
	ID        string `json:"id"`
	Text      string `json:"text"`
	Completed bool   `json:"completed"`
}

// AttachmentItem represents a downloadable assignment attachment stored as JSON.
type AttachmentItem struct {
	Name string `json:"name"`
	Size string `json:"size"`
	URL  string `json:"url,omitempty"`
}

// Course_Assignments stores assignments for a course.
type Course_Assignments struct {
	ID              string           `gorm:"primaryKey;type:text"`
	Assignment_Name string           `gorm:"not null"`
	Course_ID       string           `gorm:"type:text;not null;index"`
	Course          *Courses         `gorm:"foreignKey:Course_ID;references:ID"`
	BatchID         string           `gorm:"type:text;default:''"`
	Batch           *Batch           `gorm:"foreignKey:BatchID;references:ID"`
	Credits         int              `gorm:"not null;default:0"`
	Description     string           `gorm:"not null;default:''"`
	Deadline        time.Time        `gorm:"not null"`
	Priority        string           `gorm:"default:'medium'"`
	Color           string           `gorm:"default:'#0D8140'"`
	IsProject       bool             `gorm:"default:false"`
	Status          string           `gorm:"default:'inProgress'"`
	Progress        float64          `gorm:"default:0"`
	Checklist       []ChecklistItem  `gorm:"serializer:json;type:text;not null;default:'[]'"`
	Attachments     []AttachmentItem `gorm:"serializer:json;type:text;not null;default:'[]'"`
	CreatedAt       time.Time
}

func (Course_Assignments) TableName() string {
	return "course_assignments"
}

// Course_Materials tracks course learning documents stored in Garage object storage or local disk.
type Course_Materials struct {
	ID          string   `gorm:"primaryKey;type:text"`
	Course_ID   string   `gorm:"type:text;not null;index"`
	Course      *Courses `gorm:"foreignKey:Course_ID;references:ID"`
	Title       string   `gorm:"not null"`
	Description string   `gorm:"default:''"`
	Category    string   `gorm:"default:'Lectures'"`
	HelpsWith   string   `gorm:"default:''"`
	HelpsWithAr string   `gorm:"default:''"`
	FileName    string   `gorm:"not null"`
	FileKey     string   `gorm:"not null;index"`
	FileType    string   `gorm:"not null;default:''"`
	FileSize    int64    `gorm:"default:0"`
	FileURL     string   `gorm:"default:''"`
	Status      string   `gorm:"type:text;default:'pending';index"` // "pending" | "completed"
	UploadedBy  string   `gorm:"type:text;default:''"`
	CreatedAt   time.Time
}

func (Course_Materials) TableName() string {
	return "course_materials"
}

type CourseMaterial = Course_Materials

// HelpingResource stores external study resources linked to a course.
type HelpingResource struct {
	ID               string   `gorm:"primaryKey;type:text"`
	CourseID         string   `gorm:"type:text;not null;index"`
	Course           *Courses `gorm:"foreignKey:CourseID;references:ID"`
	Title            string   `gorm:"not null"`
	TitleAr          string   `gorm:"default:''"`
	Type             string   `gorm:"default:'web'"` // youtube, web, docs
	URL              string   `gorm:"not null"`
	Provider         string   `gorm:"default:''"`
	ProviderAr       string   `gorm:"default:''"`
	DurationOrMeta   string   `gorm:"default:''"`
	DurationOrMetaAr string   `gorm:"default:''"`
	HelpsWith        string   `gorm:"default:''"`
	HelpsWithAr      string   `gorm:"default:''"`
}

// Submission stores student assignment submissions for professor review & grading.
type Submission struct {
	ID           string              `gorm:"primaryKey;type:text"`
	AssignmentID string              `gorm:"type:text;index"`
	Assignment   *Course_Assignments `gorm:"foreignKey:AssignmentID;references:ID"`
	CourseID     string              `gorm:"type:text;not null;index"`
	Course       *Courses            `gorm:"foreignKey:CourseID;references:ID"`
	StudentID    string              `gorm:"type:text;not null;index"`
	Student      *Student            `gorm:"foreignKey:StudentID;references:ID"`
	FileName     string              `gorm:"not null"`
	FileSize     string              `gorm:"default:''"`
	FileKey      string              `gorm:"default:''"`
	FileURL      string              `gorm:"default:''"`
	Notes        string              `gorm:"default:''"`
	IsGraded     bool                `gorm:"default:false"`
	Grade        string              `gorm:"default:''"`
	Feedback     string              `gorm:"default:''"`
	MaxScore     string              `gorm:"default:'100'"`
	SubmittedAt  time.Time
	GradedAt     *time.Time
}

// LibraryItem represents a public library resource accessible to all students.
type LibraryItem struct {
	ID        string `gorm:"primaryKey;type:text"`
	Category  string `gorm:"not null;index"` // books, exams, research, videos, references
	Title     string `gorm:"not null"`
	TitleAr   string `gorm:"default:''"`
	Author    string `gorm:"default:''"`
	Year      int    `gorm:"default:0"`
	Language  string `gorm:"default:'en'"`
	Format    string `gorm:"default:'PDF'"`
	URL       string `gorm:"not null"`
	CreatedAt time.Time
}

// Announcement represents a university, college, or batch-scoped announcement.
type Announcement struct {
	ID            string    `gorm:"primaryKey;type:text"`
	Scope         string    `gorm:"not null;index"` // all, college, batch
	CollegeID     *string   `gorm:"type:text;index"`
	CollegeName   *string   `gorm:"type:text"`
	CollegeNameEn *string   `gorm:"type:text"`
	Batch         *string   `gorm:"type:text;index"`
	Title         string    `gorm:"not null"`
	TitleEn       string    `gorm:"default:''"`
	Body          string    `gorm:"not null"`
	BodyEn        string    `gorm:"default:''"`
	Important     bool      `gorm:"default:false"`
	Author        string    `gorm:"default:'Administration'"`
	CreatedAt     time.Time `gorm:"index"`
	UpdatedAt     time.Time
}
