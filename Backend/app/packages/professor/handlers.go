package professor

import (
	"errors"
	"fmt"
	"io"
	"karary/app/database"
	"karary/app/helpers"
	"karary/app/security"
	"net/http"
	"net/url"
	"path/filepath"
	"strconv"
	"strings"
)

func requireClaims(r *http.Request) (*security.Claims, bool) {
	claims, ok := security.UserFromContext(r.Context())
	if !ok || claims == nil || claims.UserId == "" {
		return nil, false
	}
	return claims, true
}

// HandleGetClasses handles GET /api/professor/classes.
func HandleGetClasses(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	res, err := GetClasses(claims.UserId)
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to load professor classes")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, res)
}

// HandleGetMaterials handles GET /api/professor/classes/{code}/materials.
func HandleGetMaterials(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	code := r.PathValue("code")
	if code == "" {
		helpers.RespondWithError(w, http.StatusBadRequest, "Class code is required")
		return
	}
	res, err := GetClassMaterials(claims.UserId, claims.Role, code)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Course not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you are not assigned to this course")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to load class materials")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, res)
}

// HandleInitiateMaterial handles POST /api/course/material/initiate.
func HandleInitiateMaterial(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	req, err := helpers.DecodeValid[InitiateMaterialRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}

	scheme := "http"
	if r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https") {
		scheme = "https"
	}
	host := r.Host
	if host == "" {
		host = "localhost:8080"
	}

	res, err := InitiateMaterialUpload(claims.UserId, claims.Role, scheme, host, req)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Course not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you are not assigned to this course")
		return
	}
	if errors.Is(err, ErrBadInput) {
		helpers.RespondWithError(w, http.StatusBadRequest, "Invalid file name")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to initiate material upload")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, res)
}

// HandleUploadMaterialFile handles PUT /api/course/material/upload/{materialId}.
func HandleUploadMaterialFile(w http.ResponseWriter, r *http.Request) {
	materialID := r.PathValue("materialId")
	expires := r.URL.Query().Get("expires")
	sig := r.URL.Query().Get("sig")

	if !VerifyUploadSignature(materialID, expires, sig) {
		helpers.RespondWithError(w, http.StatusForbidden, "Invalid or expired upload signature")
		return
	}

	mat, err := FindMaterialByID(materialID)
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to lookup material")
		return
	}
	if mat == nil {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Material not found")
		return
	}

	const maxUploadBytes = 50 << 20 // 50 MB
	data, err := io.ReadAll(io.LimitReader(r.Body, maxUploadBytes+1))
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, "Failed to read upload body")
		return
	}
	if int64(len(data)) > maxUploadBytes {
		helpers.RespondWithError(w, http.StatusRequestEntityTooLarge, "File exceeds 50 MB limit")
		return
	}

	if err := database.SaveObject(r.Context(), mat.FileKey, data, r.Header.Get("Content-Type")); err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to store uploaded file")
		return
	}

	mat.FileSize = int64(len(data))
	if err := database.DB.Save(mat).Error; err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to update material size")
		return
	}

	_ = helpers.Encode(w, r, http.StatusOK, map[string]any{
		"success":    true,
		"materialId": mat.ID,
		"fileSize":   mat.FileSize,
	})
}

// HandleServeMaterialFile handles GET /api/course/material/file/{materialId}.
func HandleServeMaterialFile(w http.ResponseWriter, r *http.Request) {
	materialID := r.PathValue("materialId")
	mat, err := FindMaterialByID(materialID)
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to lookup material")
		return
	}
	if mat == nil || mat.Status != "completed" {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Material file not found")
		return
	}

	rc, contentType, size, err := database.ReadObject(r.Context(), mat.FileKey)
	if err != nil {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Stored file not found")
		return
	}
	defer rc.Close()

	filename := filepath.Base(mat.FileName)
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

// HandleConfirmMaterial handles POST /api/course/material/confirm.
func HandleConfirmMaterial(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	req, err := helpers.DecodeValid[ConfirmMaterialRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	res, err := ConfirmMaterialUpload(claims.UserId, claims.Role, req.MaterialID)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Material not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you are not assigned to this course")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to confirm material")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, res)
}

// HandleCreateAssignment handles POST /api/course/assignment.
func HandleCreateAssignment(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	req, err := helpers.DecodeValid[CreateAssignmentRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	res, err := CreateAssignment(claims.UserId, claims.Role, req)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Course not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you are not assigned to this course")
		return
	}
	if errors.Is(err, ErrBadInput) {
		helpers.RespondWithError(w, http.StatusBadRequest, "Invalid deadline format (expected ISO-8601 or YYYY-MM-DD)")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to create assignment")
		return
	}
	_ = helpers.Encode(w, r, http.StatusCreated, res)
}

// HandleGetSubmissions handles GET /api/professor/submissions.
func HandleGetSubmissions(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	res, err := GetSubmissions(claims.UserId)
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve submissions")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, res)
}

// HandleGetSubmission handles GET /api/professor/submissions/{id}.
func HandleGetSubmission(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	id := r.PathValue("id")
	res, err := GetSubmissionDetails(claims.UserId, claims.Role, id)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Submission not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you are not assigned to this course")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve submission")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, res)
}

// HandleGradeSubmission handles POST /api/professor/submissions/{id}/grade.
func HandleGradeSubmission(w http.ResponseWriter, r *http.Request) {
	claims, ok := requireClaims(r)
	if !ok {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}
	id := r.PathValue("id")
	req, err := helpers.Decode[GradeSubmissionRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	gradeStr := ""
	switch v := req.Grade.(type) {
	case string:
		gradeStr = strings.TrimSpace(v)
	case float64:
		gradeStr = strconv.FormatFloat(v, 'f', -1, 64)
	}
	if gradeStr == "" {
		helpers.RespondWithError(w, http.StatusBadRequest, "grade is required")
		return
	}

	res, err := GradeSubmission(claims.UserId, claims.Role, id, gradeStr, req.Feedback)
	if errors.Is(err, ErrNotFound) {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Submission not found")
		return
	}
	if errors.Is(err, ErrForbidden) {
		helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: you are not assigned to this course")
		return
	}
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to grade submission")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, res)
}
