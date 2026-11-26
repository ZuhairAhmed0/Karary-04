package profile

import (
	"errors"
	"karary/app/database"
	"karary/app/helpers"
	"karary/app/security"
	"strings"

	"gorm.io/gorm"
)

func firstNonEmpty(values ...string) string {
	for _, v := range values {
		if strings.TrimSpace(v) != "" {
			return v
		}
	}
	return ""
}

// GetProfile loads the authenticated user's role-specific profile from PostgreSQL.
func GetProfile(userID, role string) (any, error) {
	var user database.User
	if err := database.DB.First(&user, "id = ?", userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, helpers.ErrUserNotFound
		}
		return nil, helpers.ClassifyDBError(err)
	}

	switch strings.ToLower(role) {
	case security.RoleStudent:
		return buildStudentProfile(&user)
	case security.RoleProfessor:
		return buildProfessorProfile(&user)
	default:
		return &AdminProfileResponse{
			ID:         user.ID,
			Role:       user.Role,
			FullName:   firstNonEmpty(user.FullNameEn, user.FullName),
			FullNameAr: user.FullName,
			Email:      user.Email,
		}, nil
	}
}

func buildStudentProfile(user *database.User) (*StudentProfileResponse, error) {
	var stu database.Student
	_ = database.DB.Preload("Batch").First(&stu, "id = ?", user.ID).Error

	collegeID := firstNonEmpty(stu.CollegeID, user.CollegeID)
	if collegeID == "" && stu.Batch != nil {
		collegeID = stu.Batch.CollegeID
	}

	var college database.College
	if collegeID != "" {
		_ = database.DB.First(&college, "id = ?", collegeID).Error
	}

	batchNum := stu.BatchNumber
	if batchNum == "" && stu.Batch != nil {
		batchNum = stu.Batch.BatchNumber
	}

	var currentCredits int64
	if stu.BatchID != "" {
		_ = database.DB.Table("courses").
			Select("COALESCE(SUM(DISTINCT courses.course_credits), 0)").
			Where("courses.id IN (?)",
				database.DB.Table("schedules").Select("DISTINCT course_id").Where("batch_id = ?", stu.BatchID),
			).
			Scan(&currentCredits).Error
	}

	majorEn := user.Department
	majorAr := user.Department
	collegeEn := college.NameEn
	collegeAr := college.NameAr
	if stu.Batch != nil {
		majorEn = firstNonEmpty(stu.Batch.SpecializationEn, stu.Batch.Specialization, majorEn)
		majorAr = firstNonEmpty(stu.Batch.Specialization, majorAr)
		collegeEn = firstNonEmpty(collegeEn, stu.Batch.FacultyEn, stu.Batch.Faculty)
		collegeAr = firstNonEmpty(collegeAr, stu.Batch.Faculty)
	}

	batchAr := ""
	if batchNum != "" {
		batchAr = "الدفعة " + batchNum
	} else if stu.Batch != nil {
		batchAr = stu.Batch.Name
	}

	return &StudentProfileResponse{
		ID:               user.ID,
		FullName:         firstNonEmpty(user.FullNameEn, user.FullName, stu.FullName),
		FullNameAr:       firstNonEmpty(user.FullName, stu.FullName),
		College:          collegeEn,
		CollegeAr:        collegeAr,
		CollegeID:        collegeID,
		Major:            majorEn,
		MajorAr:          majorAr,
		Department:       firstNonEmpty("Department of "+user.Department, user.Department),
		DepartmentAr:     majorAr,
		Batch:            batchNum,
		BatchAr:          batchAr,
		GPA:              firstNonEmpty(stu.GPA, "3.84"),
		AcademicStanding: firstNonEmpty(stu.AcademicStanding, "Excellent"),
		Standing:         firstNonEmpty(stu.StandingAr, "ممتاز"),
		Advisor:          stu.Advisor,
		AdvisorAr:        stu.AdvisorAr,
		Email:            user.Email,
		Phone:            user.Phone,
		Level:            firstNonEmpty(stu.Level, "Level 3 - Semester 5"),
		CreditsCompleted: stu.CreditsCompleted,
		CurrentCredits:   int(currentCredits),
	}, nil
}

func buildProfessorProfile(user *database.User) (*ProfessorProfileResponse, error) {
	var prof database.Professor
	_ = database.DB.First(&prof, "id = ?", user.ID).Error

	collegeID := firstNonEmpty(prof.CollegeID, user.CollegeID)
	var college database.College
	if collegeID != "" {
		_ = database.DB.First(&college, "id = ?", collegeID).Error
	}

	var coursesCount int64
	_ = database.DB.Table("schedules").
		Where("professor_id = ?", user.ID).
		Distinct("course_id").
		Count(&coursesCount).Error

	var totalStudents int64
	_ = database.DB.Table("students").
		Joins("JOIN users ON users.id = students.id").
		Where("users.is_active = ? AND students.batch_id IN (?)", true,
			database.DB.Table("schedules").Select("DISTINCT batch_id").Where("professor_id = ?", user.ID),
		).
		Distinct("students.id").
		Count(&totalStudents).Error

	var pendingReviews int64
	_ = database.DB.Table("submissions").
		Where("is_graded = ? AND course_id IN (?)", false,
			database.DB.Table("schedules").Select("DISTINCT course_id").Where("professor_id = ?", user.ID),
		).
		Count(&pendingReviews).Error

	return &ProfessorProfileResponse{
		ID:               user.ID,
		FacultyID:        "FAC-" + user.ID,
		FullName:         firstNonEmpty(user.FullNameEn, user.FullName),
		FullNameAr:       user.FullName,
		Title:            firstNonEmpty(prof.Title, "Faculty Member"),
		TitleAr:          firstNonEmpty(prof.TitleAr, prof.Title),
		College:          college.NameEn,
		CollegeAr:        college.NameAr,
		CollegeID:        collegeID,
		Department:       user.Department,
		DepartmentAr:     user.Department,
		OfficeLocation:   prof.OfficeLocation,
		OfficeLocationAr: prof.OfficeLocationAr,
		OfficeHours:      prof.OfficeHours,
		OfficeHoursAr:    prof.OfficeHoursAr,
		Email:            user.Email,
		Phone:            user.Phone,
		CoursesCount:     coursesCount,
		TotalStudents:    totalStudents,
		PendingReviews:   pendingReviews,
	}, nil
}
