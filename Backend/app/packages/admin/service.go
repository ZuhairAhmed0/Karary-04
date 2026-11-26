package admin

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"karary/app/database"
	"karary/app/helpers"
	"karary/app/packages/announcements"
	"karary/app/packages/library"
	"karary/app/security"
	"strings"
	"time"

	"gorm.io/gorm"
)

var (
	ErrNotFound    = errors.New("not found")
	ErrDuplicateID = errors.New("duplicate id")
	ErrValidation  = errors.New("validation error")
)

func randomID(prefix string) string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return prefix + hex.EncodeToString(b)
}

func resolveCollege(collegeID string) *database.College {
	var c database.College
	if err := database.DB.First(&c, "id = ?", strings.TrimSpace(collegeID)).Error; err == nil {
		return &c
	}
	return nil
}

func ensureBatch(tx *gorm.DB, collegeID, batchNum string) (string, error) {
	batchID := fmt.Sprintf("%s_%s", strings.ToUpper(strings.TrimSpace(collegeID)), strings.TrimSpace(batchNum))
	var b database.Batch
	if err := tx.First(&b, "id = ?", batchID).Error; err == nil {
		return b.ID, nil
	}
	collegeNameAr := collegeID
	collegeNameEn := collegeID
	if col := resolveCollege(collegeID); col != nil {
		collegeNameAr = col.NameAr
		collegeNameEn = col.NameEn
	}
	b = database.Batch{
		ID:             batchID,
		Name:           fmt.Sprintf("الدفعة %s - %s", batchNum, collegeNameAr),
		Faculty:        collegeNameAr,
		FacultyEn:      collegeNameEn,
		Specialization: collegeNameAr,
		CollegeID:      collegeID,
		BatchNumber:    batchNum,
	}
	if err := tx.Create(&b).Error; err != nil {
		return "", err
	}
	return b.ID, nil
}

// ─── Announcements ───────────────────────────────────────────────────────────

func ListAnnouncements() ([]announcements.AnnouncementResponse, error) {
	var rows []database.Announcement
	if err := database.DB.Order("created_at DESC").Find(&rows).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	out := make([]announcements.AnnouncementResponse, 0, len(rows))
	for _, r := range rows {
		out = append(out, announcements.MapAnnouncement(r))
	}
	return out, nil
}

func buildAnnouncementModel(id string, req AnnouncementUpsertRequest, existing *database.Announcement) (*database.Announcement, error) {
	title := strings.TrimSpace(req.Title)
	body := strings.TrimSpace(req.Body)
	if title == "" || body == "" {
		return nil, fmt.Errorf("%w: title and body are required", ErrValidation)
	}
	scope := strings.TrimSpace(strings.ToLower(req.Scope))
	if scope == "" {
		scope = "all"
	}
	if scope != "all" && scope != "college" && scope != "batch" {
		return nil, fmt.Errorf("%w: scope must be all, college, or batch", ErrValidation)
	}

	var collegeIDPtr, collegeNamePtr, collegeNameEnPtr, batchPtr *string
	if scope != "all" {
		cid := ""
		if req.CollegeID != nil {
			cid = strings.TrimSpace(*req.CollegeID)
		}
		if cid == "" {
			return nil, fmt.Errorf("%w: collegeId is required for scope %s", ErrValidation, scope)
		}
		collegeIDPtr = &cid
		if col := resolveCollege(cid); col != nil {
			ar, en := col.NameAr, col.NameEn
			collegeNamePtr = &ar
			collegeNameEnPtr = &en
		}
	}
	if scope == "batch" {
		b := ""
		if req.Batch != nil {
			b = strings.TrimSpace(*req.Batch)
		}
		if b == "" {
			return nil, fmt.Errorf("%w: batch is required for scope batch", ErrValidation)
		}
		batchPtr = &b
	}

	titleEn := strings.TrimSpace(req.TitleEn)
	if titleEn == "" {
		titleEn = title
	}
	bodyEn := strings.TrimSpace(req.BodyEn)
	if bodyEn == "" {
		bodyEn = body
	}

	author := "Administration"
	createdAt := time.Now()
	if existing != nil {
		if existing.Author != "" {
			author = existing.Author
		}
		if !existing.CreatedAt.IsZero() {
			createdAt = existing.CreatedAt
		}
	}

	return &database.Announcement{
		ID:            id,
		Scope:         scope,
		CollegeID:     collegeIDPtr,
		CollegeName:   collegeNamePtr,
		CollegeNameEn: collegeNameEnPtr,
		Batch:         batchPtr,
		Title:         title,
		TitleEn:       titleEn,
		Body:          body,
		BodyEn:        bodyEn,
		Important:     req.Important,
		Author:        author,
		CreatedAt:     createdAt,
		UpdatedAt:     time.Now(),
	}, nil
}

func CreateAnnouncement(req AnnouncementUpsertRequest) (*announcements.AnnouncementResponse, error) {
	model, err := buildAnnouncementModel(randomID("ann_"), req, nil)
	if err != nil {
		return nil, err
	}
	if err := database.DB.Create(model).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	mapped := announcements.MapAnnouncement(*model)
	return &mapped, nil
}

func UpdateAnnouncement(id string, req AnnouncementUpsertRequest) (*announcements.AnnouncementResponse, error) {
	var existing database.Announcement
	if err := database.DB.First(&existing, "id = ?", strings.TrimSpace(id)).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, helpers.ClassifyDBError(err)
	}
	updated, err := buildAnnouncementModel(existing.ID, req, &existing)
	if err != nil {
		return nil, err
	}
	if err := database.DB.Save(updated).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	mapped := announcements.MapAnnouncement(*updated)
	return &mapped, nil
}

func DeleteAnnouncement(id string) error {
	res := database.DB.Delete(&database.Announcement{}, "id = ?", strings.TrimSpace(id))
	if res.Error != nil {
		return helpers.ClassifyDBError(res.Error)
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

// ─── Students ────────────────────────────────────────────────────────────────

func ListStudents() ([]AdminStudentDTO, error) {
	var students []database.Student
	if err := database.DB.Preload("User").Preload("Batch").Order("id ASC").Find(&students).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	out := make([]AdminStudentDTO, 0, len(students))
	for _, s := range students {
		status := "active"
		email := ""
		collegeID := s.CollegeID
		batchNum := s.BatchNumber
		if s.User != nil {
			if !s.User.IsActive {
				status = "suspended"
			}
			email = s.User.Email
			if collegeID == "" {
				collegeID = s.User.CollegeID
			}
		}
		if s.Batch != nil {
			if collegeID == "" {
				collegeID = s.Batch.CollegeID
			}
			if batchNum == "" {
				batchNum = s.Batch.BatchNumber
			}
		}
		out = append(out, AdminStudentDTO{
			ID:        s.ID,
			FullName:  s.FullName,
			Email:     email,
			CollegeID: collegeID,
			Batch:     batchNum,
			Status:    status,
		})
	}
	return out, nil
}

func CreateStudent(req StudentUpsertRequest) (*AdminStudentDTO, error) {
	id := strings.TrimSpace(req.ID)
	fullName := strings.TrimSpace(req.FullName)
	collegeID := strings.TrimSpace(req.CollegeID)
	batchNum := strings.TrimSpace(req.Batch)
	if id == "" || fullName == "" || collegeID == "" || batchNum == "" {
		return nil, fmt.Errorf("%w: id, fullName, collegeId, and batch are required", ErrValidation)
	}

	var existing database.User
	if err := database.DB.First(&existing, "id = ?", id).Error; err == nil {
		return nil, ErrDuplicateID
	}

	status := strings.TrimSpace(strings.ToLower(req.Status))
	if status == "" {
		status = "active"
	}
	isActive := status != "suspended"

	hash, err := security.HashPassword("0000")
	if err != nil {
		return nil, err
	}

	err = database.DB.Transaction(func(tx *gorm.DB) error {
		batchID, err := ensureBatch(tx, collegeID, batchNum)
		if err != nil {
			return err
		}
		user := database.User{
			ID:           id,
			FullName:     fullName,
			FullNameEn:   fullName,
			PasswordHash: hash,
			Email:        strings.TrimSpace(req.Email),
			UniversityID: "KU",
			CollegeID:    collegeID,
			Role:         security.RoleStudent,
			Permissions:  []string{},
			IsActive:     isActive,
		}
		if err := tx.Select("*").Create(&user).Error; err != nil {
			return err
		}
		stu := database.Student{
			ID:               id,
			FullName:         fullName,
			BatchID:          batchID,
			CollegeID:        collegeID,
			BatchNumber:      batchNum,
			GPA:              "3.50",
			AcademicStanding: "Good",
			StandingAr:       "جيد",
		}
		return tx.Create(&stu).Error
	})
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	return &AdminStudentDTO{
		ID:        id,
		FullName:  fullName,
		Email:     strings.TrimSpace(req.Email),
		CollegeID: collegeID,
		Batch:     batchNum,
		Status:    status,
	}, nil
}

func UpdateStudent(id string, req StudentUpsertRequest) (*AdminStudentDTO, error) {
	id = strings.TrimSpace(id)
	var stu database.Student
	if err := database.DB.Preload("User").First(&stu, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, helpers.ClassifyDBError(err)
	}

	fullName := strings.TrimSpace(req.FullName)
	collegeID := strings.TrimSpace(req.CollegeID)
	batchNum := strings.TrimSpace(req.Batch)
	if fullName == "" || collegeID == "" || batchNum == "" {
		return nil, fmt.Errorf("%w: fullName, collegeId, and batch are required", ErrValidation)
	}

	status := strings.TrimSpace(strings.ToLower(req.Status))
	if status == "" {
		status = "active"
	}
	isActive := status != "suspended"

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		batchID, err := ensureBatch(tx, collegeID, batchNum)
		if err != nil {
			return err
		}
		if err := tx.Model(&database.User{}).Where("id = ?", id).Updates(map[string]any{
			"full_name":  fullName,
			"email":      strings.TrimSpace(req.Email),
			"college_id": collegeID,
			"is_active":  isActive,
		}).Error; err != nil {
			return err
		}
		return tx.Model(&database.Student{}).Where("id = ?", id).Updates(map[string]any{
			"full_name":    fullName,
			"college_id":   collegeID,
			"batch_number": batchNum,
			"batch_id":     batchID,
		}).Error
	})
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	return &AdminStudentDTO{
		ID:        id,
		FullName:  fullName,
		Email:     strings.TrimSpace(req.Email),
		CollegeID: collegeID,
		Batch:     batchNum,
		Status:    status,
	}, nil
}

func DeleteStudent(id string) error {
	id = strings.TrimSpace(id)
	var stu database.Student
	if err := database.DB.First(&stu, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return ErrNotFound
		}
		return helpers.ClassifyDBError(err)
	}

	return database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Delete(&database.RefreshToken{}, "user_id = ?", id).Error; err != nil {
			return err
		}
		if err := tx.Delete(&database.Submission{}, "student_id = ?", id).Error; err != nil {
			return err
		}
		if err := tx.Delete(&database.Student{}, "id = ?", id).Error; err != nil {
			return err
		}
		return tx.Delete(&database.User{}, "id = ?", id).Error
	})
}

// ─── Professors ──────────────────────────────────────────────────────────────

func ListProfessors() ([]AdminProfessorDTO, error) {
	var profs []database.Professor
	if err := database.DB.Preload("User").Order("id ASC").Find(&profs).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	out := make([]AdminProfessorDTO, 0, len(profs))
	for _, p := range profs {
		fullName := p.ID
		email := ""
		status := "active"
		collegeID := p.CollegeID
		if p.User != nil {
			fullName = p.User.FullName
			email = p.User.Email
			if !p.User.IsActive {
				status = "suspended"
			}
			if collegeID == "" {
				collegeID = p.User.CollegeID
			}
		}
		jobTitle := p.TitleAr
		if jobTitle == "" {
			jobTitle = p.Title
		}
		out = append(out, AdminProfessorDTO{
			ID:        p.ID,
			FullName:  fullName,
			JobTitle:  jobTitle,
			Email:     email,
			CollegeID: collegeID,
			Status:    status,
		})
	}
	return out, nil
}

func CreateProfessor(req ProfessorUpsertRequest) (*AdminProfessorDTO, error) {
	id := strings.TrimSpace(req.ID)
	fullName := strings.TrimSpace(req.FullName)
	collegeID := strings.TrimSpace(req.CollegeID)
	if id == "" || fullName == "" || collegeID == "" {
		return nil, fmt.Errorf("%w: id, fullName, and collegeId are required", ErrValidation)
	}

	var existing database.User
	if err := database.DB.First(&existing, "id = ?", id).Error; err == nil {
		return nil, ErrDuplicateID
	}

	status := strings.TrimSpace(strings.ToLower(req.Status))
	if status == "" {
		status = "active"
	}
	isActive := status != "suspended"

	hash, err := security.HashPassword("0000")
	if err != nil {
		return nil, err
	}

	jobTitle := strings.TrimSpace(req.JobTitle)
	err = database.DB.Transaction(func(tx *gorm.DB) error {
		user := database.User{
			ID:           id,
			FullName:     fullName,
			FullNameEn:   fullName,
			PasswordHash: hash,
			Email:        strings.TrimSpace(req.Email),
			UniversityID: "KU",
			CollegeID:    collegeID,
			Role:         security.RoleProfessor,
			Permissions:  []string{},
			IsActive:     isActive,
		}
		if err := tx.Select("*").Create(&user).Error; err != nil {
			return err
		}
		prof := database.Professor{
			ID:        id,
			Title:     jobTitle,
			TitleAr:   jobTitle,
			CollegeID: collegeID,
		}
		return tx.Create(&prof).Error
	})
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	return &AdminProfessorDTO{
		ID:        id,
		FullName:  fullName,
		JobTitle:  jobTitle,
		Email:     strings.TrimSpace(req.Email),
		CollegeID: collegeID,
		Status:    status,
	}, nil
}

func UpdateProfessor(id string, req ProfessorUpsertRequest) (*AdminProfessorDTO, error) {
	id = strings.TrimSpace(id)
	var prof database.Professor
	if err := database.DB.First(&prof, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, helpers.ClassifyDBError(err)
	}

	fullName := strings.TrimSpace(req.FullName)
	collegeID := strings.TrimSpace(req.CollegeID)
	if fullName == "" || collegeID == "" {
		return nil, fmt.Errorf("%w: fullName and collegeId are required", ErrValidation)
	}

	status := strings.TrimSpace(strings.ToLower(req.Status))
	if status == "" {
		status = "active"
	}
	isActive := status != "suspended"
	jobTitle := strings.TrimSpace(req.JobTitle)

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&database.User{}).Where("id = ?", id).Updates(map[string]any{
			"full_name":  fullName,
			"email":      strings.TrimSpace(req.Email),
			"college_id": collegeID,
			"is_active":  isActive,
		}).Error; err != nil {
			return err
		}
		return tx.Model(&database.Professor{}).Where("id = ?", id).Updates(map[string]any{
			"title":      jobTitle,
			"title_ar":   jobTitle,
			"college_id": collegeID,
		}).Error
	})
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}

	return &AdminProfessorDTO{
		ID:        id,
		FullName:  fullName,
		JobTitle:  jobTitle,
		Email:     strings.TrimSpace(req.Email),
		CollegeID: collegeID,
		Status:    status,
	}, nil
}

func DeleteProfessor(id string) error {
	id = strings.TrimSpace(id)
	var prof database.Professor
	if err := database.DB.First(&prof, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return ErrNotFound
		}
		return helpers.ClassifyDBError(err)
	}

	return database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Delete(&database.RefreshToken{}, "user_id = ?", id).Error; err != nil {
			return err
		}
		if err := tx.Delete(&database.Schedule{}, "professor_id = ?", id).Error; err != nil {
			return err
		}
		if err := tx.Delete(&database.Professor{}, "id = ?", id).Error; err != nil {
			return err
		}
		return tx.Delete(&database.User{}, "id = ?", id).Error
	})
}

// ─── Library ─────────────────────────────────────────────────────────────────

func ListLibrary() ([]library.LibraryItemResponse, error) {
	return library.SearchItems("all", "")
}

func CreateLibraryItem(req LibraryUpsertRequest) (*library.LibraryItemResponse, error) {
	title := strings.TrimSpace(req.Title)
	author := strings.TrimSpace(req.Author)
	cat := strings.TrimSpace(strings.ToLower(req.Category))
	url := strings.TrimSpace(req.URL)
	if title == "" || author == "" || cat == "" || req.Year <= 0 || url == "" {
		return nil, fmt.Errorf("%w: title, author, category, year, and url are required", ErrValidation)
	}

	lang := strings.TrimSpace(req.Language)
	if lang == "" {
		lang = "en"
	}
	format := strings.TrimSpace(req.Format)
	if format == "" {
		format = "PDF"
	}

	item := database.LibraryItem{
		ID:        randomID("lib_"),
		Category:  cat,
		Title:     title,
		TitleAr:   strings.TrimSpace(req.TitleAr),
		Author:    author,
		Year:      req.Year,
		Language:  lang,
		Format:    format,
		URL:       url,
		CreatedAt: time.Now(),
	}
	if err := database.DB.Create(&item).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	mapped := library.MapLibraryItem(item)
	return &mapped, nil
}

func UpdateLibraryItem(id string, req LibraryUpsertRequest) (*library.LibraryItemResponse, error) {
	var item database.LibraryItem
	if err := database.DB.First(&item, "id = ?", strings.TrimSpace(id)).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, helpers.ClassifyDBError(err)
	}

	title := strings.TrimSpace(req.Title)
	author := strings.TrimSpace(req.Author)
	cat := strings.TrimSpace(strings.ToLower(req.Category))
	url := strings.TrimSpace(req.URL)
	if title == "" || author == "" || cat == "" || req.Year <= 0 || url == "" {
		return nil, fmt.Errorf("%w: title, author, category, year, and url are required", ErrValidation)
	}

	item.Title = title
	item.TitleAr = strings.TrimSpace(req.TitleAr)
	item.Author = author
	item.Category = cat
	item.Year = req.Year
	if strings.TrimSpace(req.Language) != "" {
		item.Language = strings.TrimSpace(req.Language)
	}
	if strings.TrimSpace(req.Format) != "" {
		item.Format = strings.TrimSpace(req.Format)
	}
	item.URL = url

	if err := database.DB.Save(&item).Error; err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	mapped := library.MapLibraryItem(item)
	return &mapped, nil
}

func DeleteLibraryItem(id string) error {
	res := database.DB.Delete(&database.LibraryItem{}, "id = ?", strings.TrimSpace(id))
	if res.Error != nil {
		return helpers.ClassifyDBError(res.Error)
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}
