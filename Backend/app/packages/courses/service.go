package courses

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"karary/app/database"
	"karary/app/helpers"
	"karary/app/security"
	"math"
	"path/filepath"
	"strings"
	"time"
)

var (
	ErrForbidden     = errors.New("forbidden")
	ErrNotFound      = errors.New("not found")
	ErrAlreadyGraded = errors.New("submission already graded")
	ErrBadInput      = errors.New("bad input")
)

func randomSubID() string {
	var b [8]byte
	_, _ = rand.Read(b[:])
	return "sub_" + hex.EncodeToString(b[:])
}

func formatFileSize(n int64) string {
	if n >= 1024*1024 {
		return fmt.Sprintf("%.1f MB", float64(n)/(1024*1024))
	}
	kb := int64(math.Round(float64(n) / 1024))
	if kb < 1 {
		kb = 1
	}
	return fmt.Sprintf("%d KB", kb)
}

func mapStudentSubmission(s database.Submission) StudentSubmissionInfo {
	maxScore := s.MaxScore
	if maxScore == "" {
		maxScore = "100"
	}
	return StudentSubmissionInfo{
		ID:          s.ID,
		FileName:    s.FileName,
		FileSize:    s.FileSize,
		FileURL:     s.FileURL,
		Notes:       s.Notes,
		IsGraded:    s.IsGraded,
		Grade:       s.Grade,
		Feedback:    s.Feedback,
		MaxScore:    maxScore,
		SubmittedAt: s.SubmittedAt.Format("2006-01-02 15:04"),
	}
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

func dayShortName(day int) string {
	days := []string{"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"}
	if day >= 0 && day < len(days) {
		return days[day]
	}
	return "Sun"
}

func resolveProfessorName(s *database.Schedule) string {
	if s == nil {
		return ""
	}
	if strings.TrimSpace(s.Professor_Name) != "" {
		return s.Professor_Name
	}
	if s.Professor != nil && s.Professor.User != nil {
		if s.Professor.User.FullNameEn != "" {
			return s.Professor.User.FullNameEn
		}
		return s.Professor.User.FullName
	}
	return ""
}

func formatDaysLeft(deadline time.Time) string {
	diff := time.Until(deadline)
	days := int(math.Ceil(diff.Hours() / 24))
	if days < 0 {
		return "Overdue"
	}
	if days == 0 {
		return "Due today"
	}
	if days == 1 {
		return "1 day left"
	}
	return fmt.Sprintf("%d days left", days)
}

func mapAssignment(a database.Course_Assignments) AssignmentInfo {
	courseCode := a.Course_ID
	if a.Course != nil && a.Course.Course_Code != "" {
		courseCode = a.Course.Course_Code
	}
	color := a.Color
	if color == "" {
		color = "#0D8140"
	}
	priority := a.Priority
	if priority == "" {
		priority = "medium"
	}
	status := a.Status
	if status == "" {
		status = "inProgress"
	}
	checklist := a.Checklist
	if checklist == nil {
		checklist = []database.ChecklistItem{}
	}
	attachments := a.Attachments
	if attachments == nil {
		attachments = []database.AttachmentItem{}
	}
	return AssignmentInfo{
		ID:             a.ID,
		AssignmentName: a.Assignment_Name,
		Title:          a.Assignment_Name,
		CourseID:       a.Course_ID,
		Course:         courseCode,
		Deadline:       a.Deadline.Format(time.RFC3339),
		Priority:       priority,
		Color:          color,
		Description:    a.Description,
		DaysLeft:       formatDaysLeft(a.Deadline),
		Progress:       a.Progress,
		Status:         status,
		IsProject:      a.IsProject,
		Checklist:      checklist,
		Attachments:    attachments,
	}
}

func mapMaterial(m database.Course_Materials) MaterialInfo {
	matType := m.Category
	if matType == "" {
		matType = "Lecture Slides"
	}
	format := strings.ToUpper(m.FileType)
	if format == "" {
		format = "PDF"
	}
	return MaterialInfo{
		ID:          m.ID,
		Title:       m.Title,
		Type:        matType,
		Category:    m.Category,
		Size:        m.FileSize,
		FileSize:    m.FileSize,
		Date:        m.CreatedAt.Format("2006-01-02"),
		Format:      format,
		HelpsWith:   m.HelpsWith,
		HelpsWithAr: m.HelpsWithAr,
		FileURL:     m.FileURL,
	}
}

// GetMyCourses returns the deduplicated list of courses for a student or professor.
func GetMyCourses(userID, role string) (*CoursesResponse, error) {
	var (
		schedules []database.Schedule
		err       error
	)

	switch strings.ToLower(role) {
	case security.RoleStudent:
		schedules, err = GetStudentSchedules(userID)
	case security.RoleProfessor:
		schedules, err = GetProfessorSchedules(userID)
	default:
		return nil, ErrForbidden
	}
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	seen := make(map[string]bool)
	out := make([]CourseResponse, 0)
	for i := range schedules {
		s := &schedules[i]
		if s.Course == nil {
			continue
		}
		if seen[s.Course.ID] {
			continue
		}
		seen[s.Course.ID] = true

		c := s.Course
		profName := resolveProfessorName(s)
		accent := c.AccentColor
		if accent == "" {
			accent = "#0D8140"
		}
		sem := c.Semester
		if sem == "" {
			sem = "Semester 5 (Fall 2026)"
		}

		out = append(out, CourseResponse{
			ID:              c.ID,
			CourseCode:      c.Course_Code,
			Code:            c.Course_Code,
			CourseName:      c.Course_Name,
			Title:           c.Course_Name,
			CourseNameAr:    c.CourseNameAr,
			CourseCredits:   c.Course_Credits,
			Credits:         c.Course_Credits,
			Type:            c.Course_Type,
			ByProfessor:     profName,
			Professor:       profName,
			Description:     c.Discrption,
			Status:          "In Progress",
			AccentColor:     accent,
			Progress:        c.Progress,
			HasPendingTasks: HasPendingAssignments(c.ID),
			Semester:        sem,
			Schedule: &ScheduleSummary{
				Time:      fmt.Sprintf("%s • %s", dayShortName(s.DayOfWeek), periodTime(s.Period)),
				Hall:      s.Hall,
				DayOfWeek: s.DayOfWeek,
				Period:    s.Period,
			},
		})
	}

	return &CoursesResponse{
		Success: true,
		Courses: out,
	}, nil
}

func authorizeCourseAccess(userID, role, courseID string) error {
	switch strings.ToLower(role) {
	case security.RoleStudent:
		enrolled, err := IsStudentEnrolledInCourse(userID, courseID)
		if err != nil {
			return helpers.ClassifyDBError(err)
		}
		if !enrolled {
			return ErrForbidden
		}
	case security.RoleProfessor:
		teaches, err := IsProfessorTeachingCourse(userID, courseID)
		if err != nil {
			return helpers.ClassifyDBError(err)
		}
		if !teaches {
			return ErrForbidden
		}
	case security.RoleAdmin:
		// Admin can view any course
	default:
		return ErrForbidden
	}
	return nil
}

// GetCourseDetails returns full metadata, materials, assignments, and helping resources for a course.
func GetCourseDetails(userID, role, courseIDOrCode string) (*CourseDetailsResponse, error) {
	c, err := FindCourseByIDOrCode(courseIDOrCode)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if c == nil {
		return nil, ErrNotFound
	}

	if err := authorizeCourseAccess(userID, role, c.ID); err != nil {
		return nil, err
	}

	sched, _ := GetCoursePrimarySchedule(c.ID, userID, role)
	mats, err := GetCourseMaterials(c.ID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	asgs, err := GetCourseAssignments(c.ID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	hrs, err := GetCourseHelpingResources(c.ID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	matOut := make([]MaterialInfo, 0, len(mats))
	for _, m := range mats {
		matOut = append(matOut, mapMaterial(m))
	}
	asgOut := make([]AssignmentInfo, 0, len(asgs))
	hasPending := false
	for _, a := range asgs {
		if a.Status != "completed" {
			hasPending = true
		}
		asgOut = append(asgOut, mapAssignment(a))
	}
	hrOut := make([]HelpingResourceInfo, 0, len(hrs))
	for _, h := range hrs {
		hrOut = append(hrOut, HelpingResourceInfo{
			ID:               h.ID,
			Title:            h.Title,
			TitleAr:          h.TitleAr,
			Type:             h.Type,
			URL:              h.URL,
			Provider:         h.Provider,
			ProviderAr:       h.ProviderAr,
			DurationOrMeta:   h.DurationOrMeta,
			DurationOrMetaAr: h.DurationOrMetaAr,
			HelpsWith:        h.HelpsWith,
			HelpsWithAr:      h.HelpsWithAr,
		})
	}

	accent := c.AccentColor
	if accent == "" {
		accent = "#0D8140"
	}
	sem := c.Semester
	if sem == "" {
		sem = "Semester 5 (Fall 2026)"
	}

	var schedSummary *ScheduleSummary
	if sched != nil {
		schedSummary = &ScheduleSummary{
			Time:      fmt.Sprintf("%s • %s", dayShortName(sched.DayOfWeek), periodTime(sched.Period)),
			Hall:      sched.Hall,
			DayOfWeek: sched.DayOfWeek,
			Period:    sched.Period,
		}
	}

	return &CourseDetailsResponse{
		Success: true,
		Course: CourseInfo{
			ID:              c.ID,
			CourseCode:      c.Course_Code,
			Code:            c.Course_Code,
			CourseName:      c.Course_Name,
			Title:           c.Course_Name,
			CourseNameAr:    c.CourseNameAr,
			CourseCredits:   c.Course_Credits,
			Credits:         c.Course_Credits,
			Type:            c.Course_Type,
			ByProfessor:     resolveProfessorName(sched),
			Professor:       resolveProfessorName(sched),
			Description:     c.Discrption,
			Status:          "In Progress",
			AccentColor:     accent,
			Progress:        c.Progress,
			HasPendingTasks: hasPending,
			Semester:        sem,
			Schedule:        schedSummary,
		},
		Materials:        matOut,
		Assignments:      asgOut,
		HelpingResources: hrOut,
	}, nil
}

// GetCourseMaterialForDownload verifies course access and returns the completed material record.
func GetCourseMaterialForDownload(userID, role, courseIDOrCode, materialID string) (*database.Course_Materials, error) {
	c, err := FindCourseByIDOrCode(courseIDOrCode)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if c == nil {
		return nil, ErrNotFound
	}
	if err := authorizeCourseAccess(userID, role, c.ID); err != nil {
		return nil, err
	}
	mat, err := FindCourseMaterialByID(c.ID, materialID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if mat == nil {
		return nil, ErrNotFound
	}
	return mat, nil
}

// GetMySchedule returns the weekly schedule for a student or professor.
func GetMySchedule(userID, role string) (*ScheduleResponse, error) {
	var (
		schedules []database.Schedule
		err       error
	)
	switch strings.ToLower(role) {
	case security.RoleStudent:
		schedules, err = GetStudentSchedules(userID)
	case security.RoleProfessor:
		schedules, err = GetProfessorSchedules(userID)
	default:
		return nil, ErrForbidden
	}
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	out := make([]ScheduleItemResponse, 0, len(schedules))
	for i := range schedules {
		s := &schedules[i]
		courseCode := s.Course_ID
		courseTitle := s.Course_ID
		if s.Course != nil {
			courseCode = s.Course.Course_Code
			courseTitle = fmt.Sprintf("%s • %s", s.Course.Course_Code, s.Course.Course_Name)
		}
		groupName := s.GroupName
		if groupName == "" && s.Batch != nil {
			groupName = s.Batch.Name
		}
		out = append(out, ScheduleItemResponse{
			ID:         s.ID,
			Time:       periodTime(s.Period),
			Title:      courseTitle,
			Location:   s.Hall,
			Instructor: resolveProfessorName(s),
			Status:     "future",
			CourseCode: courseCode,
			DayOfWeek:  s.DayOfWeek,
			Period:     s.Period,
			GroupID:    s.BatchID,
			GroupName:  groupName,
		})
	}
	return &ScheduleResponse{
		Success:  true,
		Schedule: out,
	}, nil
}

// GetAssignmentDetails returns a single assignment if the user has access to its course.
func GetAssignmentDetails(userID, role, assignmentID string) (*AssignmentInfo, error) {
	asg, err := FindAssignmentByID(assignmentID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if asg == nil {
		return nil, ErrNotFound
	}

	switch strings.ToLower(role) {
	case security.RoleStudent:
		enrolled, err := IsStudentEnrolledInCourse(userID, asg.Course_ID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !enrolled {
			return nil, ErrForbidden
		}
	case security.RoleProfessor:
		teaches, err := IsProfessorTeachingCourse(userID, asg.Course_ID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	case security.RoleAdmin:
	default:
		return nil, ErrForbidden
	}

	mapped := mapAssignment(*asg)
	if strings.EqualFold(role, security.RoleStudent) {
		if sub, err := FindStudentSubmission(asg.ID, userID); err == nil && sub != nil {
			info := mapStudentSubmission(*sub)
			mapped.MySubmission = &info
		}
	}
	return &mapped, nil
}

// SubmitAssignment uploads a student's assignment file and creates/updates their submission record.
func SubmitAssignment(ctx context.Context, userID, role, assignmentID, fileName, contentType string, data []byte, notes string) (*SubmitAssignmentResponse, error) {
	if !strings.EqualFold(role, security.RoleStudent) {
		return nil, ErrForbidden
	}
	asg, err := FindAssignmentByID(assignmentID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if asg == nil {
		return nil, ErrNotFound
	}
	enrolled, err := IsStudentEnrolledInCourse(userID, asg.Course_ID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if !enrolled {
		return nil, ErrForbidden
	}

	cleanName := filepath.Base(strings.TrimSpace(fileName))
	if cleanName == "" || cleanName == "." || cleanName == ".." || len(data) == 0 {
		return nil, ErrBadInput
	}

	existing, err := FindStudentSubmission(asg.ID, userID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if existing != nil && existing.IsGraded {
		return nil, ErrAlreadyGraded
	}

	subID := randomSubID()
	if existing != nil && existing.ID != "" {
		subID = existing.ID
	}
	fileKey := fmt.Sprintf("submissions/%s/%s/%s_%s", asg.Course_ID, asg.ID, subID, cleanName)
	if err := database.SaveObject(ctx, fileKey, data, contentType); err != nil {
		return nil, err
	}

	sub := database.Submission{
		ID:           subID,
		AssignmentID: asg.ID,
		CourseID:     asg.Course_ID,
		StudentID:    userID,
		FileName:     cleanName,
		FileSize:     formatFileSize(int64(len(data))),
		FileKey:      fileKey,
		FileURL:      "/api/assignment/submission/file/" + subID,
		Notes:        strings.TrimSpace(notes),
		MaxScore:     "100",
		SubmittedAt:  time.Now(),
	}
	if existing != nil {
		sub.IsGraded = existing.IsGraded
		sub.Grade = existing.Grade
		sub.Feedback = existing.Feedback
		if existing.MaxScore != "" {
			sub.MaxScore = existing.MaxScore
		}
	}
	if err := SaveSubmission(&sub); err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	return &SubmitAssignmentResponse{
		Success:    true,
		Message:    "Assignment submitted successfully",
		Submission: mapStudentSubmission(sub),
	}, nil
}

// GetSubmissionFileForDownload verifies access to a submission file (owner student, course professor, or admin).
func GetSubmissionFileForDownload(userID, role, submissionID string) (*database.Submission, error) {
	sub, err := FindSubmissionByID(submissionID)
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if sub == nil {
		return nil, ErrNotFound
	}
	switch strings.ToLower(role) {
	case security.RoleStudent:
		if sub.StudentID != userID {
			return nil, ErrForbidden
		}
	case security.RoleProfessor:
		teaches, err := IsProfessorTeachingCourse(userID, sub.CourseID)
		if err != nil {
			return nil, helpers.ClassifyDBError(err)
		}
		if !teaches {
			return nil, ErrForbidden
		}
	case security.RoleAdmin:
	default:
		return nil, ErrForbidden
	}
	return sub, nil
}
