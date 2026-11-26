package professor

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"karary/app/database"
	"karary/app/helpers"
	"karary/app/security"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

var (
	ErrForbidden = errors.New("forbidden")
	ErrNotFound  = errors.New("not found")
	ErrBadInput  = errors.New("bad input")
)

func randomID(prefix string) string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return prefix + hex.EncodeToString(b)
}

func dayShortName(day int) string {
	days := []string{"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"}
	if day >= 0 && day < len(days) {
		return days[day]
	}
	return "Sun"
}

func periodTime(period int) string {
	switch period {
	case 1:
		return "08:00 - 10:00"
	case 2:
		return "10:30 - 12:30"
	case 3:
		return "13:00 - 15:00"
	default:
		return "08:00 - 10:00"
	}
}

func signUploadToken(materialID string, expires int64) string {
	mac := hmac.New(sha256.New, security.JWTKey)
	_, _ = fmt.Fprintf(mac, "%s:%d", materialID, expires)
	return hex.EncodeToString(mac.Sum(nil))
}

func VerifyUploadSignature(materialID, expiresStr, sig string) bool {
	exp, err := strconv.ParseInt(expiresStr, 10, 64)
	if err != nil || time.Now().Unix() > exp {
		return false
	}
	expected := signUploadToken(materialID, exp)
	return hmac.Equal([]byte(expected), []byte(sig))
}

// GetClasses aggregates classes taught by the professor.
func GetClasses(professorID string) (*ProfessorClassesResponse, error) {
	schedules, err := GetSchedulesForProfessor(professorID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	type agg struct {
		course   *database.Courses
		days     []string
		seenDays map[string]bool
		timeStr  string
		room     string
		batches  map[string]bool
	}
	var order []string
	grouped := make(map[string]*agg)

	for i := range schedules {
		s := &schedules[i]
		if s.Course == nil {
			continue
		}
		g, ok := grouped[s.Course.ID]
		if !ok {
			g = &agg{
				course:   s.Course,
				seenDays: make(map[string]bool),
				timeStr:  periodTime(s.Period),
				room:     s.Hall,
				batches:  make(map[string]bool),
			}
			grouped[s.Course.ID] = g
			order = append(order, s.Course.ID)
		}
		d := dayShortName(s.DayOfWeek)
		if !g.seenDays[d] {
			g.seenDays[d] = true
			g.days = append(g.days, d)
		}
		if s.BatchID != "" {
			g.batches[s.BatchID] = true
		}
	}

	classes := make([]ProfessorClassResponse, 0, len(order))
	for _, cid := range order {
		g := grouped[cid]
		batchIDs := make([]string, 0, len(g.batches))
		for b := range g.batches {
			batchIDs = append(batchIDs, b)
		}
		studentsCount := CountStudentsInBatches(batchIDs)
		schedDisplay := fmt.Sprintf("%s • %s", strings.Join(g.days, " & "), g.timeStr)
		level := g.course.Level
		if level == "" {
			level = "Level 3"
		}
		classes = append(classes, ProfessorClassResponse{
			ID:       g.course.ID,
			Code:     g.course.Course_Code,
			Title:    g.course.Course_Name,
			TitleAr:  g.course.CourseNameAr,
			Level:    level,
			Students: studentsCount,
			Room:     g.room,
			Time:     schedDisplay,
			Schedule: schedDisplay,
			Credits:  g.course.Course_Credits,
			Progress: g.course.Progress,
		})
	}

	return &ProfessorClassesResponse{
		Success: true,
		Classes: classes,
	}, nil
}

func mapMaterial(m database.Course_Materials) ProfessorMaterialResponse {
	cat := m.Category
	if cat == "" {
		cat = "Lectures"
	}
	matType := cat
	switch strings.ToLower(cat) {
	case "lectures":
		matType = "Lecture Slides"
	case "labs":
		matType = "Lab Manual"
	case "references":
		matType = "Reference"
	}
	fmtStr := strings.ToUpper(m.FileType)
	if fmtStr == "" {
		fmtStr = "PDF"
	}
	return ProfessorMaterialResponse{
		ID:        m.ID,
		Title:     m.Title,
		Name:      m.Title,
		Type:      matType,
		Category:  cat,
		Size:      m.FileSize,
		FileSize:  m.FileSize,
		Date:      m.CreatedAt.Format("2006-01-02"),
		CreatedAt: m.CreatedAt.Format(time.RFC3339),
		Format:    fmtStr,
		FileURL:   m.FileURL,
	}
}

// GetClassMaterials returns completed materials for a course taught by the professor.
func GetClassMaterials(professorID, role, codeOrID string) (*ProfessorMaterialsResponse, error) {
	c, err := FindCourseByIDOrCode(codeOrID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if c == nil {
		return nil, ErrNotFound
	}
	if !strings.EqualFold(role, security.RoleAdmin) {
		teaches, err := IsProfessorTeachingCourse(professorID, c.ID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	}

	mats, err := GetCompletedCourseMaterials(c.ID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	out := make([]ProfessorMaterialResponse, 0, len(mats))
	for _, m := range mats {
		out = append(out, mapMaterial(m))
	}
	return &ProfessorMaterialsResponse{
		Success:   true,
		Materials: out,
	}, nil
}

// InitiateMaterialUpload creates a pending material record and returns a signed upload URL.
func InitiateMaterialUpload(professorID, role, scheme, host string, req InitiateMaterialRequest) (*InitiateMaterialResponse, error) {
	c, err := FindCourseByIDOrCode(req.CourseID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if c == nil {
		return nil, ErrNotFound
	}
	if !strings.EqualFold(role, security.RoleAdmin) {
		teaches, err := IsProfessorTeachingCourse(professorID, c.ID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	}

	cleanName := filepath.Base(strings.TrimSpace(req.FileName))
	if cleanName == "" || cleanName == "." || cleanName == ".." {
		return nil, ErrBadInput
	}
	fileType := strings.TrimSpace(req.FileType)
	if fileType == "" {
		fileType = strings.TrimPrefix(strings.ToLower(filepath.Ext(cleanName)), ".")
	}
	if fileType == "" {
		fileType = "pdf"
	}
	category := strings.TrimSpace(req.Category)
	if category == "" {
		category = "Lectures"
	}

	matID := randomID("mat_")
	fileKey := fmt.Sprintf("courses/%s/%s_%s", c.ID, matID, cleanName)
	mat := database.Course_Materials{
		ID:         matID,
		Course_ID:  c.ID,
		Title:      strings.TrimSpace(req.Title),
		Category:   category,
		FileName:   cleanName,
		FileKey:    fileKey,
		FileType:   strings.ToLower(fileType),
		FileSize:   req.FileSize,
		Status:     "pending",
		UploadedBy: professorID,
	}
	if err := database.DB.Create(&mat).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	expires := time.Now().Add(15 * time.Minute).Unix()
	sig := signUploadToken(matID, expires)
	uploadURL := fmt.Sprintf("%s://%s/api/course/material/upload/%s?expires=%d&sig=%s", scheme, host, matID, expires, sig)

	return &InitiateMaterialResponse{
		Success:    true,
		MaterialID: matID,
		UploadURL:  uploadURL,
		FileKey:    fileKey,
		ExpiresIn:  900,
	}, nil
}

// ConfirmMaterialUpload marks a pending material completed and sets its download URL.
func ConfirmMaterialUpload(professorID, role, materialID string) (*ConfirmMaterialResponse, error) {
	mat, err := FindMaterialByID(materialID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if mat == nil {
		return nil, ErrNotFound
	}
	if !strings.EqualFold(role, security.RoleAdmin) {
		teaches, err := IsProfessorTeachingCourse(professorID, mat.Course_ID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	}

	mat.Status = "completed"
	mat.FileURL = "/api/course/material/file/" + mat.ID
	if err := database.DB.Save(mat).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	mapped := mapMaterial(*mat)
	return &ConfirmMaterialResponse{
		Success:  true,
		Message:  "Material confirmed and published successfully",
		Material: &mapped,
	}, nil
}

// CreateAssignment creates a new assignment for a course taught by the professor.
func CreateAssignment(professorID, role string, req CreateAssignmentRequest) (*CreateAssignmentResponse, error) {
	c, err := FindCourseByIDOrCode(req.CourseID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if c == nil {
		return nil, ErrNotFound
	}
	if !strings.EqualFold(role, security.RoleAdmin) {
		teaches, err := IsProfessorTeachingCourse(professorID, c.ID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	}

	deadline, err := parseDeadline(req.Deadline)
	if err != nil {
		return nil, ErrBadInput
	}

	credits := req.Credits
	if credits <= 0 {
		credits = 1
	}
	color := c.AccentColor
	if color == "" {
		color = "#0D8140"
	}

	asg := database.Course_Assignments{
		ID:              randomID("asg_"),
		Assignment_Name: strings.TrimSpace(req.AssignmentName),
		Course_ID:       c.ID,
		Credits:         credits,
		Description:     strings.TrimSpace(req.Description),
		Deadline:        deadline,
		Priority:        "high",
		Color:           color,
		Status:          "inProgress",
		Checklist: []database.ChecklistItem{
			{ID: "chk_1", Text: "Review assignment requirements", Completed: false},
			{ID: "chk_2", Text: "Submit final solution before deadline", Completed: false},
		},
		Attachments: []database.AttachmentItem{},
	}
	if err := database.DB.Create(&asg).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	return &CreateAssignmentResponse{
		Success: true,
		Assignment: &CreatedAssignmentDTO{
			ID:             asg.ID,
			CourseID:       asg.Course_ID,
			AssignmentName: asg.Assignment_Name,
			Description:    asg.Description,
			Deadline:       asg.Deadline.Format(time.RFC3339),
			Credits:        asg.Credits,
			CreatedAt:      asg.CreatedAt.Format(time.RFC3339),
		},
	}, nil
}

func parseDeadline(raw string) (time.Time, error) {
	s := strings.TrimSpace(raw)
	if t, err := time.Parse(time.RFC3339, s); err == nil {
		return t, nil
	}
	if t, err := time.Parse("2006-01-02", s); err == nil {
		return t.Add(23*time.Hour + 59*time.Minute), nil
	}
	return time.Time{}, errors.New("invalid deadline format")
}

func mapSubmission(s database.Submission) SubmissionResponse {
	stuName := s.StudentID
	email := ""
	phone := ""
	college := ""
	major := ""
	level := ""
	if s.Student != nil {
		stuName = s.Student.FullName
		level = s.Student.Level
		collegeID := s.Student.CollegeID
		if s.Student.User != nil {
			if s.Student.User.FullNameEn != "" && s.Student.User.FullName != "" {
				stuName = fmt.Sprintf("%s (%s)", s.Student.User.FullName, s.Student.User.FullNameEn)
			} else if s.Student.User.FullName != "" {
				stuName = s.Student.User.FullName
			}
			email = s.Student.User.Email
			phone = s.Student.User.Phone
			if collegeID == "" {
				collegeID = s.Student.User.CollegeID
			}
			major = s.Student.User.Department
		}
		if s.Student.Batch != nil {
			if s.Student.Batch.Specialization != "" {
				major = s.Student.Batch.Specialization
			}
			if s.Student.Batch.Faculty != "" {
				college = s.Student.Batch.Faculty
			}
		}
		if college == "" && collegeID != "" {
			college = FindCollegeName(collegeID)
		}
	}

	classCode := s.CourseID
	courseDisplay := s.CourseID
	if s.Course != nil {
		classCode = s.Course.Course_Code
		courseDisplay = fmt.Sprintf("%s • %s", s.Course.Course_Code, s.Course.Course_Name)
	}
	asgTitle := "Assignment"
	if s.Assignment != nil {
		asgTitle = s.Assignment.Assignment_Name
	}
	submitted := s.SubmittedAt.Format("2006-01-02 15:04")
	maxScore := s.MaxScore
	if maxScore == "" {
		maxScore = "100"
	}
	return SubmissionResponse{
		ID:              s.ID,
		StudentName:     stuName,
		StudentID:       s.StudentID,
		ClassCode:       classCode,
		Course:          courseDisplay,
		AssignmentTitle: asgTitle,
		SubmittedAt:     submitted,
		SubmissionDate:  submitted,
		FileName:        s.FileName,
		FileSize:        s.FileSize,
		FileURL:         s.FileURL,
		Notes:           s.Notes,
		IsGraded:        s.IsGraded,
		Grade:           s.Grade,
		Feedback:        s.Feedback,
		MaxScore:        maxScore,
		College:         college,
		Major:           major,
		Level:           level,
		Email:           email,
		Phone:           phone,
	}
}

// GetSubmissions returns submissions for courses taught by the professor.
func GetSubmissions(professorID string) (*SubmissionsListResponse, error) {
	subs, err := GetSubmissionsForProfessor(professorID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	out := make([]SubmissionResponse, 0, len(subs))
	for _, s := range subs {
		out = append(out, mapSubmission(s))
	}
	return &SubmissionsListResponse{
		Success:     true,
		Submissions: out,
	}, nil
}

// GetSubmissionDetails returns a single submission if the professor teaches the course.
func GetSubmissionDetails(professorID, role, submissionID string) (*SubmissionResponse, error) {
	sub, err := FindSubmissionByID(submissionID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if sub == nil {
		return nil, ErrNotFound
	}
	if !strings.EqualFold(role, security.RoleAdmin) {
		teaches, err := IsProfessorTeachingCourse(professorID, sub.CourseID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	}
	mapped := mapSubmission(*sub)
	return &mapped, nil
}

// GradeSubmission sets grade and feedback on a student's submission.
func GradeSubmission(professorID, role, submissionID, grade, feedback string) (*GradeSubmissionResponse, error) {
	sub, err := FindSubmissionByID(submissionID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if sub == nil {
		return nil, ErrNotFound
	}
	if !strings.EqualFold(role, security.RoleAdmin) {
		teaches, err := IsProfessorTeachingCourse(professorID, sub.CourseID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	}

	now := time.Now()
	sub.Grade = strings.TrimSpace(grade)
	sub.Feedback = strings.TrimSpace(feedback)
	sub.IsGraded = true
	sub.GradedAt = &now

	if err := database.DB.Save(sub).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	return &GradeSubmissionResponse{
		Success:      true,
		Message:      "Submission graded successfully",
		SubmissionID: sub.ID,
		Grade:        sub.Grade,
		IsGraded:     true,
	}, nil
}
