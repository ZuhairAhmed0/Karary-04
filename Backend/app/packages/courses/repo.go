package courses

import (
	"errors"
	"karary/app/database"
	"strings"

	"gorm.io/gorm"
)

type CourseScheduleRow struct {
	Course        database.Courses
	Schedule      database.Schedule
	ProfessorName string
	BatchName     string
}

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

func GetStudentBatchID(userID string) (string, error) {
	var stu database.Student
	err := database.DB.Select("batch_id").First(&stu, "id = ?", userID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return "", nil
		}
		return "", err
	}
	return stu.BatchID, nil
}

func IsStudentEnrolledInCourse(userID, courseID string) (bool, error) {
	batchID, err := GetStudentBatchID(userID)
	if err != nil || batchID == "" {
		return false, err
	}
	var count int64
	err = database.DB.Model(&database.Schedule{}).
		Where("course_id = ? AND batch_id = ?", courseID, batchID).
		Count(&count).Error
	return count > 0, err
}

func IsProfessorTeachingCourse(userID, courseID string) (bool, error) {
	var count int64
	err := database.DB.Model(&database.Schedule{}).
		Where("course_id = ? AND professor_id = ?", courseID, userID).
		Count(&count).Error
	return count > 0, err
}

func GetStudentSchedules(userID string) ([]database.Schedule, error) {
	batchID, err := GetStudentBatchID(userID)
	if err != nil || batchID == "" {
		return []database.Schedule{}, err
	}
	var schedules []database.Schedule
	err = database.DB.
		Preload("Course").
		Preload("Batch").
		Preload("Professor.User").
		Where("batch_id = ?", batchID).
		Order("day_of_week ASC, period ASC").
		Find(&schedules).Error
	return schedules, err
}

func GetProfessorSchedules(userID string) ([]database.Schedule, error) {
	var schedules []database.Schedule
	err := database.DB.
		Preload("Course").
		Preload("Batch").
		Preload("Professor.User").
		Where("professor_id = ?", userID).
		Order("day_of_week ASC, period ASC").
		Find(&schedules).Error
	return schedules, err
}

func GetCoursePrimarySchedule(courseID, userID, role string) (*database.Schedule, error) {
	var s database.Schedule
	q := database.DB.Preload("Professor.User").Where("course_id = ?", courseID)
	if strings.EqualFold(role, "student") {
		if batchID, _ := GetStudentBatchID(userID); batchID != "" {
			q = q.Where("batch_id = ?", batchID)
		}
	} else if strings.EqualFold(role, "professor") {
		q = q.Where("professor_id = ?", userID)
	}
	err := q.Order("day_of_week ASC, period ASC").First(&s).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &s, nil
}

func GetCourseMaterials(courseID string) ([]database.Course_Materials, error) {
	var mats []database.Course_Materials
	err := database.DB.
		Where("course_id = ? AND status = ?", courseID, "completed").
		Order("created_at DESC").
		Find(&mats).Error
	return mats, err
}

func FindCourseMaterialByID(courseID, materialID string) (*database.Course_Materials, error) {
	var mat database.Course_Materials
	err := database.DB.
		Where("id = ? AND course_id = ? AND status = ?", strings.TrimSpace(materialID), strings.TrimSpace(courseID), "completed").
		First(&mat).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &mat, nil
}

func GetCourseAssignments(courseID string) ([]database.Course_Assignments, error) {
	var asgs []database.Course_Assignments
	err := database.DB.
		Where("course_id = ?", courseID).
		Order("deadline ASC").
		Find(&asgs).Error
	return asgs, err
}

func GetCourseHelpingResources(courseID string) ([]database.HelpingResource, error) {
	var hrs []database.HelpingResource
	err := database.DB.
		Where("course_id = ?", courseID).
		Find(&hrs).Error
	return hrs, err
}

func HasPendingAssignments(courseID string) bool {
	var count int64
	_ = database.DB.Model(&database.Course_Assignments{}).
		Where("course_id = ? AND status <> ?", courseID, "completed").
		Count(&count).Error
	return count > 0
}

func FindAssignmentByID(id string) (*database.Course_Assignments, error) {
	var asg database.Course_Assignments
	err := database.DB.Preload("Course").First(&asg, "id = ?", strings.TrimSpace(id)).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &asg, nil
}

func FindStudentSubmission(assignmentID, studentID string) (*database.Submission, error) {
	var sub database.Submission
	err := database.DB.
		Where("assignment_id = ? AND student_id = ?", strings.TrimSpace(assignmentID), strings.TrimSpace(studentID)).
		Order("submitted_at DESC").
		First(&sub).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &sub, nil
}

func FindSubmissionByID(id string) (*database.Submission, error) {
	var sub database.Submission
	err := database.DB.First(&sub, "id = ?", strings.TrimSpace(id)).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &sub, nil
}

func SaveSubmission(sub *database.Submission) error {
	return database.DB.Save(sub).Error
}
