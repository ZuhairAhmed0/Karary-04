package courses

import "karary/app/database"

type ScheduleSummary struct {
	Time      string `json:"time"`
	Hall      string `json:"hall"`
	DayOfWeek int    `json:"dayOfWeek"`
	Period    int    `json:"period"`
}

type CourseResponse struct {
	ID              string           `json:"id"`
	CourseCode      string           `json:"courseCode"`
	Code            string           `json:"code"`
	CourseName      string           `json:"courseName"`
	Title           string           `json:"title"`
	CourseNameAr    string           `json:"courseNameAr,omitempty"`
	CourseCredits   int              `json:"courseCredits"`
	Credits         int              `json:"credits"`
	Type            string           `json:"type"`
	ByProfessor     string           `json:"byProfessor"`
	Professor       string           `json:"professor"`
	Description     string           `json:"description"`
	Status          string           `json:"status"`
	AccentColor     string           `json:"accentColor"`
	Progress        float64          `json:"progress"`
	HasPendingTasks bool             `json:"hasPendingTasks"`
	Semester        string           `json:"semester"`
	Schedule        *ScheduleSummary `json:"schedule,omitempty"`
}

type CoursesResponse struct {
	Success bool             `json:"success"`
	Courses []CourseResponse `json:"courses"`
}

type CourseInfo struct {
	ID              string           `json:"id"`
	CourseCode      string           `json:"courseCode"`
	Code            string           `json:"code"`
	CourseName      string           `json:"courseName"`
	Title           string           `json:"title"`
	CourseNameAr    string           `json:"courseNameAr,omitempty"`
	CourseCredits   int              `json:"courseCredits"`
	Credits         int              `json:"credits"`
	Type            string           `json:"type"`
	ByProfessor     string           `json:"byProfessor"`
	Professor       string           `json:"professor"`
	Description     string           `json:"description"`
	Status          string           `json:"status"`
	AccentColor     string           `json:"accentColor"`
	Progress        float64          `json:"progress"`
	HasPendingTasks bool             `json:"hasPendingTasks"`
	Semester        string           `json:"semester"`
	Schedule        *ScheduleSummary `json:"schedule,omitempty"`
}

type MaterialInfo struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Type        string `json:"type"`
	Category    string `json:"category,omitempty"`
	Size        int64  `json:"size"`
	FileSize    int64  `json:"fileSize"`
	Date        string `json:"date"`
	Format      string `json:"format"`
	HelpsWith   string `json:"helpsWith,omitempty"`
	HelpsWithAr string `json:"helpsWithAr,omitempty"`
	FileURL     string `json:"fileUrl,omitempty"`
}

type AssignmentInfo struct {
	ID             string                    `json:"id"`
	AssignmentName string                    `json:"assignmentName"`
	Title          string                    `json:"title"`
	CourseID       string                    `json:"courseId"`
	Course         string                    `json:"course"`
	Deadline       string                    `json:"deadline"`
	Priority       string                    `json:"priority"`
	Color          string                    `json:"color"`
	Description    string                    `json:"description"`
	DaysLeft       string                    `json:"daysLeft,omitempty"`
	Progress       float64                   `json:"progress"`
	Status         string                    `json:"status"`
	IsProject      bool                      `json:"isProject"`
	Checklist      []database.ChecklistItem  `json:"checklist"`
	Attachments    []database.AttachmentItem `json:"attachments"`
	MySubmission   *StudentSubmissionInfo    `json:"mySubmission,omitempty"`
}

type StudentSubmissionInfo struct {
	ID          string `json:"id"`
	FileName    string `json:"fileName"`
	FileSize    string `json:"fileSize"`
	FileURL     string `json:"fileUrl,omitempty"`
	Notes       string `json:"notes,omitempty"`
	IsGraded    bool   `json:"isGraded"`
	Grade       string `json:"grade,omitempty"`
	Feedback    string `json:"feedback,omitempty"`
	MaxScore    string `json:"maxScore,omitempty"`
	SubmittedAt string `json:"submittedAt"`
}

type SubmitAssignmentResponse struct {
	Success    bool                  `json:"success"`
	Message    string                `json:"message"`
	Submission StudentSubmissionInfo `json:"submission"`
}

type HelpingResourceInfo struct {
	ID               string `json:"id"`
	Title            string `json:"title"`
	TitleAr          string `json:"titleAr,omitempty"`
	Type             string `json:"type"`
	URL              string `json:"url"`
	Provider         string `json:"provider"`
	ProviderAr       string `json:"providerAr,omitempty"`
	DurationOrMeta   string `json:"durationOrMeta,omitempty"`
	DurationOrMetaAr string `json:"durationOrMetaAr,omitempty"`
	HelpsWith        string `json:"helpsWith,omitempty"`
	HelpsWithAr      string `json:"helpsWithAr,omitempty"`
}

type CourseDetailsResponse struct {
	Success          bool                  `json:"success"`
	Course           CourseInfo            `json:"course"`
	Materials        []MaterialInfo        `json:"materials"`
	Assignments      []AssignmentInfo      `json:"assignments"`
	HelpingResources []HelpingResourceInfo `json:"helpingResources"`
}

type ScheduleItemResponse struct {
	ID         string `json:"id"`
	Time       string `json:"time"`
	Title      string `json:"title"`
	Location   string `json:"location"`
	Instructor string `json:"instructor"`
	Status     string `json:"status"`
	CourseCode string `json:"courseCode"`
	DayOfWeek  int    `json:"dayOfWeek"`
	Period     int    `json:"period"`
	GroupID    string `json:"groupId,omitempty"`
	GroupName  string `json:"groupName,omitempty"`
}

type ScheduleResponse struct {
	Success  bool                   `json:"success"`
	Schedule []ScheduleItemResponse `json:"schedule"`
}
