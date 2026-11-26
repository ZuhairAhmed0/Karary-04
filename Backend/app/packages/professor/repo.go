package professor

import (
	"errors"
	"karary/app/database"
	"strings"

	"gorm.io/gorm"
)

func FindCourseByIDOrCode(idOrCode string) (*database.Courses, error) {
	var c database.Courses
	clean := strings.TrimSpace(idOrCode)
	err := database.DB.
		Where("LOWER(id) = LOWER(?) OR LOWER(course_code) = LOWER(?)", clean, clean).
		First(&c).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &c, nil
}

func IsProfessorTeachingCourse(professorID, courseID string) (bool, error) {
	var count int64
	err := database.DB.Model(&database.Schedule{}).
		Where("course_id = ? AND professor_id = ?", courseID, professorID).
		Count(&count).Error
	return count > 0, err
}

func GetSchedulesForProfessor(professorID string) ([]database.Schedule, error) {
	var schedules []database.Schedule
	err := database.DB.
		Preload("Course").
		Preload("Batch").
		Where("professor_id = ?", professorID).
		Order("day_of_week ASC, period ASC").
		Find(&schedules).Error
	return schedules, err
}

func CountStudentsInBatches(batchIDs []string) int64 {
	if len(batchIDs) == 0 {
		return 0
	}
	var count int64
	_ = database.DB.Table("students").
		Joins("JOIN users ON users.id = students.id").
		Where("users.is_active = ? AND students.batch_id IN ?", true, batchIDs).
		Distinct("students.id").
		Count(&count).Error
	return count
}

func GetCompletedCourseMaterials(courseID string) ([]database.Course_Materials, error) {
	var mats []database.Course_Materials
	err := database.DB.
		Where("course_id = ? AND status = ?", courseID, "completed").
		Order("created_at DESC").
		Find(&mats).Error
	return mats, err
}

func FindMaterialByID(materialID string) (*database.Course_Materials, error) {
	var mat database.Course_Materials
	err := database.DB.First(&mat, "id = ?", strings.TrimSpace(materialID)).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &mat, nil
}

func GetSubmissionsForProfessor(professorID string) ([]database.Submission, error) {
	var subs []database.Submission
	err := database.DB.
		Preload("Course").
		Preload("Assignment").
		Preload("Student.User").
		Preload("Student.Batch").
		Where("course_id IN (?)",
			database.DB.Table("schedules").Select("DISTINCT course_id").Where("professor_id = ?", professorID),
		).
		Order("submitted_at DESC").
		Find(&subs).Error
	return subs, err
}

func FindSubmissionByID(id string) (*database.Submission, error) {
	var sub database.Submission
	err := database.DB.
		Preload("Course").
		Preload("Assignment").
		Preload("Student.User").
		Preload("Student.Batch").
		First(&sub, "id = ?", strings.TrimSpace(id)).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &sub, nil
}

func FindCollegeName(collegeID string) string {
	if collegeID == "" {
		return ""
	}
	var c database.College
	if err := database.DB.First(&c, "id = ?", collegeID).Error; err == nil {
		if c.NameAr != "" {
			return c.NameAr
		}
		return c.NameEn
	}
	return ""
}
