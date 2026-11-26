package professor

type ProfessorClassResponse struct {
	ID       string  `json:"id"`
	Code     string  `json:"code"`
	Title    string  `json:"title"`
	TitleAr  string  `json:"titleAr,omitempty"`
	Level    string  `json:"level"`
	Students int64   `json:"students"`
	Room     string  `json:"room"`
	Time     string  `json:"time"`
	Schedule string  `json:"schedule"`
	Credits  int     `json:"credits"`
	Progress float64 `json:"progress"`
}

type ProfessorClassesResponse struct {
	Success bool                     `json:"success"`
	Classes []ProfessorClassResponse `json:"classes"`
}

type ProfessorMaterialResponse struct {
	ID        string `json:"id"`
	Title     string `json:"title"`
	Name      string `json:"name"`
	Type      string `json:"type"`
	Category  string `json:"category"`
	Size      int64  `json:"size"`
	FileSize  int64  `json:"fileSize"`
	Date      string `json:"date"`
	CreatedAt string `json:"createdAt"`
	Format    string `json:"format"`
	FileURL   string `json:"fileUrl,omitempty"`
}

type ProfessorMaterialsResponse struct {
	Success   bool                        `json:"success"`
	Materials []ProfessorMaterialResponse `json:"materials"`
}

type InitiateMaterialRequest struct {
	CourseID string `json:"courseId"`
	Title    string `json:"title"`
	Category string `json:"category" validate:"optional"`
	FileName string `json:"fileName"`
	FileType string `json:"fileType" validate:"optional"`
	FileSize int64  `json:"fileSize" validate:"optional"`
}

type InitiateMaterialResponse struct {
	Success    bool   `json:"success"`
	MaterialID string `json:"materialId"`
	UploadURL  string `json:"uploadUrl"`
	FileKey    string `json:"fileKey"`
	ExpiresIn  int    `json:"expiresIn"`
}

type ConfirmMaterialRequest struct {
	MaterialID string `json:"materialId"`
}

type ConfirmMaterialResponse struct {
	Success  bool                       `json:"success"`
	Message  string                     `json:"message"`
	Material *ProfessorMaterialResponse `json:"material,omitempty"`
}

type CreateAssignmentRequest struct {
	CourseID       string `json:"courseId"`
	AssignmentName string `json:"assignmentName"`
	Description    string `json:"description" validate:"optional"`
	Deadline       string `json:"deadline"`
	Credits        int    `json:"credits" validate:"optional"`
}

type CreatedAssignmentDTO struct {
	ID             string `json:"id"`
	CourseID       string `json:"courseId"`
	AssignmentName string `json:"assignmentName"`
	Description    string `json:"description"`
	Deadline       string `json:"deadline"`
	Credits        int    `json:"credits"`
	CreatedAt      string `json:"createdAt"`
}

type CreateAssignmentResponse struct {
	Success    bool                  `json:"success"`
	Assignment *CreatedAssignmentDTO `json:"assignment"`
}

type SubmissionResponse struct {
	ID              string `json:"id"`
	StudentName     string `json:"studentName"`
	StudentID       string `json:"studentId"`
	ClassCode       string `json:"classCode"`
	Course          string `json:"course"`
	AssignmentTitle string `json:"assignmentTitle"`
	SubmittedAt     string `json:"submittedAt"`
	SubmissionDate  string `json:"submissionDate"`
	FileName        string `json:"fileName"`
	FileSize        string `json:"fileSize"`
	FileURL         string `json:"fileUrl,omitempty"`
	Notes           string `json:"notes,omitempty"`
	IsGraded        bool   `json:"isGraded"`
	Grade           string `json:"grade"`
	Feedback        string `json:"feedback"`
	MaxScore        string `json:"maxScore"`
	College         string `json:"college,omitempty"`
	Major           string `json:"major,omitempty"`
	Level           string `json:"level,omitempty"`
	Email           string `json:"email,omitempty"`
	Phone           string `json:"phone,omitempty"`
}

type SubmissionsListResponse struct {
	Success     bool                 `json:"success"`
	Submissions []SubmissionResponse `json:"submissions"`
}

type GradeSubmissionRequest struct {
	Grade    any    `json:"grade"`
	Feedback string `json:"feedback"`
}

type GradeSubmissionResponse struct {
	Success      bool   `json:"success"`
	Message      string `json:"message"`
	SubmissionID string `json:"submissionId"`
	Grade        string `json:"grade"`
	IsGraded     bool   `json:"isGraded"`
}
