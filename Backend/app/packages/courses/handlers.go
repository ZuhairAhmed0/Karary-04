package courses

import (
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"path/filepath"
	"strconv"
	"strings"

	"karary/app/database"
	"karary/app/helpers"
	"karary/app/security"
)

type ctxKey string

const (
	CtxUserID ctxKey = "user_id"
	CtxRole   ctxKey = "role"
)

func extractAuth(r *http.Request) (string, string) {
	if claims, ok := security.UserFromContext(r.Context()); ok && claims != nil {
		return claims.UserId, claims.Role
	}
	var userID, role string
	if uid, ok := r.Context().Value(CtxUserID).(string); ok {
		userID = uid
	}
	if rle, ok := r.Context().Value(CtxRole).(string); ok {
		role = rle
	}
	return userID, role
}

// HandleGetCourses handles GET /api/courses and GET /api/course.
func HandleGetCourses(w http.ResponseWriter, r *http.Request) {
	userID, role := extractAuth(r)
	if userID == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}

	res, err := GetMyCourses(userID, role)
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: insufficient role permissions")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve courses")
		return
	}

	if err := helpers.Encode(w, r, http.StatusOK, res); err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Error encoding response")
	}
}

// HandleGetCourse handles GET /api/courses/{id} and GET /api/course/{id}.
func HandleGetCourse(w http.ResponseWriter, r *http.Request) {
	userID, role := extractAuth(r)
	if userID == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	courseID := r.PathValue("id")
	if courseID == "" {
		helpers.RespondWithError(w, http.StatusBadRequest, "Course ID is required")
		return
	}

	res, err := GetCourseDetails(userID, role, courseID)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Course not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you do not have access to this course")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve course details")
		return
	}

	if err := helpers.Encode(w, r, http.StatusOK, res); err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Error encoding response")
	}
}

// HandleGetSchedule handles GET /api/course/schedule and GET /api/schedule.
func HandleGetSchedule(w http.ResponseWriter, r *http.Request) {
	userID, role := extractAuth(r)
	if userID == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}

	res, err := GetMySchedule(userID, role)
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: insufficient role permissions")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve schedule")
		return
	}

	if err := helpers.Encode(w, r, http.StatusOK, res); err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Error encoding response")
	}
}

// HandleGetAssignment handles GET /api/assignment/{id}.
func HandleGetAssignment(w http.ResponseWriter, r *http.Request) {
	userID, role := extractAuth(r)
	if userID == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	assignmentID := r.PathValue("id")
	if assignmentID == "" {
		helpers.RespondWithError(w, http.StatusBadRequest, "Assignment ID is required")
		return
	}

	res, err := GetAssignmentDetails(userID, role, assignmentID)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Assignment not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you do not have access to this assignment")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve assignment details")
		return
	}

	if err := helpers.Encode(w, r, http.StatusOK, res); err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Error encoding response")
	}
}

// HandleDownloadCourseMaterial handles GET /api/courses/{id}/materials/{materialId}/download.
func HandleDownloadCourseMaterial(w http.ResponseWriter, r *http.Request) {
	userID, role := extractAuth(r)
	if userID == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	courseID := r.PathValue("id")
	materialID := r.PathValue("materialId")
	if courseID == "" || materialID == "" {
		helpers.RespondWithError(w, http.StatusBadRequest, "Course ID and Material ID are required")
		return
	}

	mat, err := GetCourseMaterialForDownload(userID, role, courseID, materialID)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Material not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you do not have access to this course")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve course material")
		return
	}
	if mat.FileKey == "" {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Stored file not found")
		return
	}

	rc, contentType, size, err := database.ReadObject(r.Context(), mat.FileKey)
	if err != nil {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Stored file not found")
		return
	}
	defer rc.Close()

	filename := filepath.Base(mat.FileName)
	if filename == "" || filename == "." {
		ext := mat.FileType
		if ext == "" {
			ext = "pdf"
		}
		filename = fmt.Sprintf("%s.%s", mat.ID, ext)
	}

	w.Header().Set("Content-Type", contentType)
	w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=%q; filename*=UTF-8''%s", filename, url.PathEscape(filename)))
	w.Header().Set("X-Content-Type-Options", "nosniff")
	if size > 0 {
		w.Header().Set("Content-Length", strconv.FormatInt(size, 10))
	}
	w.WriteHeader(http.StatusOK)
	_, _ = io.Copy(w, rc)
}

// HandleSubmitAssignment handles POST /api/assignment/{id}/submit.
func HandleSubmitAssignment(w http.ResponseWriter, r *http.Request) {
	userID, role := extractAuth(r)
	if userID == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	assignmentID := r.PathValue("id")
	if assignmentID == "" {
		helpers.RespondWithError(w, http.StatusBadRequest, "Assignment ID is required")
		return
	}

	const maxUploadBytes = 25 << 20
	r.Body = http.MaxBytesReader(w, r.Body, maxUploadBytes)
	if err := r.ParseMultipartForm(maxUploadBytes); err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, "Invalid multipart upload or file exceeds 25 MB limit")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, "Submission file is required")
		return
	}
	defer file.Close()

	data, err := io.ReadAll(file)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, "Failed to read uploaded file")
		return
	}
	notes := r.FormValue("notes")
	contentType := header.Header.Get("Content-Type")
	if contentType == "" {
		contentType = "application/octet-stream"
	}

	res, err := SubmitAssignment(r.Context(), userID, role, assignmentID, header.Filename, contentType, data, notes)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Assignment not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you cannot submit to this assignment")
		return
	}
	if errors.Is(err, ErrAlreadyGraded) {
		helpers.RespondWithCodedError(w, http.StatusConflict, "ALREADY_GRADED", "This submission has already been graded")
		return
	}
	if errors.Is(err, ErrBadInput) {
		helpers.RespondWithError(w, http.StatusBadRequest, "Invalid submission file")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to submit assignment")
		return
	}

	_ = helpers.Encode(w, r, http.StatusOK, res)
}

// HandleServeSubmissionFile handles GET /api/assignment/submission/file/{submissionId}.
func HandleServeSubmissionFile(w http.ResponseWriter, r *http.Request) {
	userID, role := extractAuth(r)
	if userID == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	submissionID := r.PathValue("submissionId")
	if submissionID == "" {
		helpers.RespondWithError(w, http.StatusBadRequest, "Submission ID is required")
		return
	}

	sub, err := GetSubmissionFileForDownload(userID, role, submissionID)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Submission not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you do not have access to this submission")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve submission")
		return
	}
	if sub.FileKey == "" {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Stored file not found")
		return
	}

	rc, contentType, size, err := database.ReadObject(r.Context(), sub.FileKey)
	if err != nil {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Stored file not found")
		return
	}
	defer rc.Close()

	filename := filepath.Base(sub.FileName)
	disposition := "inline"
	if dl := r.URL.Query().Get("download"); dl == "1" || strings.EqualFold(dl, "true") {
		disposition = "attachment"
	}
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("Content-Disposition", fmt.Sprintf("%s; filename=%q; filename*=UTF-8''%s", disposition, filename, url.PathEscape(filename)))
	w.Header().Set("X-Content-Type-Options", "nosniff")
	if size > 0 {
		w.Header().Set("Content-Length", strconv.FormatInt(size, 10))
	}
	w.WriteHeader(http.StatusOK)
	_, _ = io.Copy(w, rc)
}
