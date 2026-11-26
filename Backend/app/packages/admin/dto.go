package admin

import "karary/app/packages/announcements"

type AnnouncementUpsertRequest struct {
	Title     string  `json:"title"`
	TitleEn   string  `json:"titleEn"`
	Body      string  `json:"body"`
	BodyEn    string  `json:"bodyEn"`
	Scope     string  `json:"scope"`
	CollegeID *string `json:"collegeId"`
	Batch     *string `json:"batch"`
	Important bool    `json:"important"`
}

type AdminAnnouncementsResponse struct {
	Success       bool                                 `json:"success"`
	Announcements []announcements.AnnouncementResponse `json:"announcements"`
}

type AdminStudentDTO struct {
	ID        string `json:"id"`
	FullName  string `json:"fullName"`
	Email     string `json:"email"`
	CollegeID string `json:"collegeId"`
	Batch     string `json:"batch"`
	Status    string `json:"status"`
}

type AdminStudentsResponse struct {
	Success  bool              `json:"success"`
	Students []AdminStudentDTO `json:"students"`
}

type StudentUpsertRequest struct {
	ID        string `json:"id"`
	FullName  string `json:"fullName"`
	Email     string `json:"email"`
	CollegeID string `json:"collegeId"`
	Batch     string `json:"batch"`
	Status    string `json:"status"`
}

type AdminProfessorDTO struct {
	ID        string `json:"id"`
	FullName  string `json:"fullName"`
	JobTitle  string `json:"jobTitle"`
	Email     string `json:"email"`
	CollegeID string `json:"collegeId"`
	Status    string `json:"status"`
}

type AdminProfessorsResponse struct {
	Success    bool                `json:"success"`
	Professors []AdminProfessorDTO `json:"professors"`
}

type ProfessorUpsertRequest struct {
	ID        string `json:"id"`
	FullName  string `json:"fullName"`
	JobTitle  string `json:"jobTitle"`
	Email     string `json:"email"`
	CollegeID string `json:"collegeId"`
	Status    string `json:"status"`
}

type LibraryUpsertRequest struct {
	Title    string `json:"title"`
	TitleAr  string `json:"titleAr"`
	Author   string `json:"author"`
	Year     int    `json:"year"`
	Language string `json:"language"`
	Format   string `json:"format"`
	Category string `json:"category"`
	URL      string `json:"url"`
}
