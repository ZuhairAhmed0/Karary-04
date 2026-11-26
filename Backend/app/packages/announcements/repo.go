package announcements

import (
	"karary/app/database"
	"karary/app/security"
	"strings"
)

func MapAnnouncement(a database.Announcement) AnnouncementResponse {
	titleEn := a.TitleEn
	if titleEn == "" {
		titleEn = a.Title
	}
	bodyEn := a.BodyEn
	if bodyEn == "" {
		bodyEn = a.Body
	}
	return AnnouncementResponse{
		ID:            a.ID,
		Scope:         a.Scope,
		CollegeID:     a.CollegeID,
		CollegeName:   a.CollegeName,
		CollegeNameEn: a.CollegeNameEn,
		Batch:         a.Batch,
		Title:         a.Title,
		TitleEn:       titleEn,
		Body:          a.Body,
		BodyEn:        bodyEn,
		Important:     a.Important,
		Author:        a.Author,
		CreatedAt:     FormatAnnouncementTime(a.CreatedAt),
	}
}

func GetScopedAnnouncements(userID, role string) ([]AnnouncementResponse, error) {
	db := database.DB.Model(&database.Announcement{})

	switch strings.ToLower(role) {
	case security.RoleStudent:
		var stu database.Student
		collegeID := ""
		batchNum := ""
		if err := database.DB.Preload("Batch").First(&stu, "id = ?", userID).Error; err == nil {
			collegeID = stu.CollegeID
			batchNum = stu.BatchNumber
			if stu.Batch != nil {
				if collegeID == "" {
					collegeID = stu.Batch.CollegeID
				}
				if batchNum == "" {
					batchNum = stu.Batch.BatchNumber
				}
			}
		}
		if collegeID == "" {
			var u database.User
			if err := database.DB.Select("college_id").First(&u, "id = ?", userID).Error; err == nil {
				collegeID = u.CollegeID
			}
		}
		db = db.Where(
			"scope = 'all' OR (scope = 'college' AND college_id = ?) OR (scope = 'batch' AND college_id = ? AND batch = ?)",
			collegeID, collegeID, batchNum,
		)
	case security.RoleProfessor:
		collegeID := ""
		var prof database.Professor
		if err := database.DB.Select("college_id").First(&prof, "id = ?", userID).Error; err == nil {
			collegeID = prof.CollegeID
		}
		if collegeID == "" {
			var u database.User
			if err := database.DB.Select("college_id").First(&u, "id = ?", userID).Error; err == nil {
				collegeID = u.CollegeID
			}
		}
		db = db.Where("scope = 'all' OR (scope = 'college' AND college_id = ?)", collegeID)
	case security.RoleAdmin:
		// All announcements visible
	default:
		db = db.Where("scope = 'all'")
	}

	var rows []database.Announcement
	if err := db.Order("created_at DESC").Find(&rows).Error; err != nil {
		return nil, err
	}

	out := make([]AnnouncementResponse, 0, len(rows))
	for _, r := range rows {
		out = append(out, MapAnnouncement(r))
	}
	return out, nil
}
