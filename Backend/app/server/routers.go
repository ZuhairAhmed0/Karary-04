package server

import (
	"karary/app/helpers"
	"karary/app/packages/admin"
	"karary/app/packages/announcements"
	"karary/app/packages/auth"
	"karary/app/packages/courses"
	"karary/app/packages/library"
	"karary/app/packages/professor"
	"karary/app/packages/profile"
	"karary/app/security"
	"net/http"
)

// addRoutes registers all API routes on the mux.
func addRoutes(mux *http.ServeMux) {
	adminOnly := func(h http.HandlerFunc) http.HandlerFunc {
		return AuthMiddleware(RoleMiddleware(security.RoleAdmin)(h))
	}
	profOnly := func(h http.HandlerFunc) http.HandlerFunc {
		return AuthMiddleware(RoleMiddleware(security.RoleProfessor, security.RoleAdmin)(h))
	}

	// Health check
	healthHandler := func(w http.ResponseWriter, r *http.Request) {
		_ = helpers.Encode(w, r, http.StatusOK, map[string]any{"status": "ok", "service": "karary-api"})
	}
	mux.HandleFunc("GET /api/health", healthHandler)
	mux.HandleFunc("GET /health", healthHandler)
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		_ = helpers.Encode(w, r, http.StatusOK, map[string]any{
			"status":  "ok",
			"service": "Karary University Portal API",
			"version": "2.0.0",
		})
	})

	// 1. Auth
	mux.HandleFunc("POST /api/auth/login", auth.HandleLogin)
	mux.HandleFunc("POST /api/auth/refresh", auth.HandleRefresh)
	mux.HandleFunc("POST /api/auth/logout", auth.HandleLogout)
	mux.HandleFunc("GET /api/auth/me", AuthMiddleware(auth.HandleMe))

	// 2. Profile, Courses, Schedule & Assignments
	mux.HandleFunc("GET /api/profile", AuthMiddleware(profile.HandleGetProfile))

	mux.HandleFunc("GET /api/courses", AuthMiddleware(courses.HandleGetCourses))
	mux.HandleFunc("GET /api/course", AuthMiddleware(courses.HandleGetCourses))
	mux.HandleFunc("GET /api/course/schedule", AuthMiddleware(courses.HandleGetSchedule))
	mux.HandleFunc("GET /api/schedule", AuthMiddleware(courses.HandleGetSchedule))
	mux.HandleFunc("GET /api/courses/{id}", AuthMiddleware(courses.HandleGetCourse))
	mux.HandleFunc("GET /api/course/{id}", AuthMiddleware(courses.HandleGetCourse))
	mux.HandleFunc("GET /api/courses/{id}/materials/{materialId}/download", AuthMiddleware(courses.HandleDownloadCourseMaterial))
	mux.HandleFunc("GET /api/course/{id}/materials/{materialId}/download", AuthMiddleware(courses.HandleDownloadCourseMaterial))
	mux.HandleFunc("GET /api/assignment/{id}", AuthMiddleware(courses.HandleGetAssignment))
	mux.HandleFunc("POST /api/assignment/{id}/submit", AuthMiddleware(courses.HandleSubmitAssignment))
	mux.HandleFunc("GET /api/assignment/submission/file/{submissionId}", AuthMiddleware(courses.HandleServeSubmissionFile))

	// 3. Professor
	mux.HandleFunc("GET /api/professor/classes", profOnly(professor.HandleGetClasses))
	mux.HandleFunc("GET /api/professor/classes/{code}/materials", profOnly(professor.HandleGetMaterials))
	mux.HandleFunc("POST /api/course/material/initiate", profOnly(professor.HandleInitiateMaterial))
	mux.HandleFunc("PUT /api/course/material/upload/{materialId}", professor.HandleUploadMaterialFile)
	mux.HandleFunc("GET /api/course/material/file/{materialId}", professor.HandleServeMaterialFile)
	mux.HandleFunc("POST /api/course/material/confirm", profOnly(professor.HandleConfirmMaterial))
	mux.HandleFunc("POST /api/course/assignment", profOnly(professor.HandleCreateAssignment))
	mux.HandleFunc("GET /api/professor/submissions", profOnly(professor.HandleGetSubmissions))
	mux.HandleFunc("GET /api/professor/submissions/{id}", profOnly(professor.HandleGetSubmission))
	mux.HandleFunc("POST /api/professor/submissions/{id}/grade", profOnly(professor.HandleGradeSubmission))

	// 4. Public Library
	mux.HandleFunc("GET /api/library", AuthMiddleware(library.HandleListLibrary))
	mux.HandleFunc("GET /api/library/{id}", AuthMiddleware(library.HandleGetLibraryItem))

	// 5. Announcements (scoped server-side by authenticated user's DB college/batch)
	mux.HandleFunc("GET /api/announcements", AuthMiddleware(announcements.HandleListAnnouncements))

	// 6. Admin Portal
	mux.HandleFunc("GET /api/admin/announcements", adminOnly(admin.HandleListAnnouncements))
	mux.HandleFunc("POST /api/admin/announcements", adminOnly(admin.HandleCreateAnnouncement))
	mux.HandleFunc("PUT /api/admin/announcements/{id}", adminOnly(admin.HandleUpdateAnnouncement))
	mux.HandleFunc("DELETE /api/admin/announcements/{id}", adminOnly(admin.HandleDeleteAnnouncement))

	mux.HandleFunc("GET /api/admin/students", adminOnly(admin.HandleListStudents))
	mux.HandleFunc("POST /api/admin/students", adminOnly(admin.HandleCreateStudent))
	mux.HandleFunc("PUT /api/admin/students/{id}", adminOnly(admin.HandleUpdateStudent))
	mux.HandleFunc("DELETE /api/admin/students/{id}", adminOnly(admin.HandleDeleteStudent))

	mux.HandleFunc("GET /api/admin/professors", adminOnly(admin.HandleListProfessors))
	mux.HandleFunc("POST /api/admin/professors", adminOnly(admin.HandleCreateProfessor))
	mux.HandleFunc("PUT /api/admin/professors/{id}", adminOnly(admin.HandleUpdateProfessor))
	mux.HandleFunc("DELETE /api/admin/professors/{id}", adminOnly(admin.HandleDeleteProfessor))

	mux.HandleFunc("GET /api/admin/library", adminOnly(admin.HandleListLibrary))
	mux.HandleFunc("POST /api/admin/library", adminOnly(admin.HandleCreateLibraryItem))
	mux.HandleFunc("PUT /api/admin/library/{id}", adminOnly(admin.HandleUpdateLibraryItem))
	mux.HandleFunc("DELETE /api/admin/library/{id}", adminOnly(admin.HandleDeleteLibraryItem))
}
