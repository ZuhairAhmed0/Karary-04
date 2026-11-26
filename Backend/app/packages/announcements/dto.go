package announcements

import "time"

type AnnouncementResponse struct {
	ID            string  `json:"id"`
	Scope         string  `json:"scope"`
	CollegeID     *string `json:"collegeId,omitempty"`
	CollegeName   *string `json:"collegeName,omitempty"`
	CollegeNameEn *string `json:"collegeNameEn,omitempty"`
	Batch         *string `json:"batch,omitempty"`
	Title         string  `json:"title"`
	TitleEn       string  `json:"titleEn"`
	Body          string  `json:"body"`
	BodyEn        string  `json:"bodyEn"`
	Important     bool    `json:"important"`
	Author        string  `json:"author"`
	CreatedAt     string  `json:"createdAt"`
}

type AnnouncementsListResponse struct {
	Success       bool                   `json:"success"`
	Announcements []AnnouncementResponse `json:"announcements"`
}

func FormatAnnouncementTime(t time.Time) string {
	return t.UTC().Format(time.RFC3339)
}
