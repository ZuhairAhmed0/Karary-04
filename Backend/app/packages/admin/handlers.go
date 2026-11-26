package admin

import (
	"errors"
	"karary/app/helpers"
	"net/http"
)

func handleServiceError(w http.ResponseWriter, err error, fallback string) {
	switch {
	case errors.Is(err, ErrNotFound):
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Resource not found")
	case errors.Is(err, ErrDuplicateID):
		helpers.RespondWithCodedError(w, http.StatusConflict, "DUPLICATE_ID", "University ID already exists")
	case errors.Is(err, ErrValidation):
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
	default:
		helpers.RespondWithError(w, http.StatusInternalServerError, fallback)
	}
}

// ─── Announcements ───────────────────────────────────────────────────────────

func HandleListAnnouncements(w http.ResponseWriter, r *http.Request) {
	items, err := ListAnnouncements()
	if err != nil {
		handleServiceError(w, err, "Failed to load announcements")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, AdminAnnouncementsResponse{
		Success:       true,
		Announcements: items,
	})
}

func HandleCreateAnnouncement(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[AnnouncementUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := CreateAnnouncement(req)
	if err != nil {
		handleServiceError(w, err, "Failed to create announcement")
		return
	}
	_ = helpers.Encode(w, r, http.StatusCreated, item)
}

func HandleUpdateAnnouncement(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[AnnouncementUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := UpdateAnnouncement(r.PathValue("id"), req)
	if err != nil {
		handleServiceError(w, err, "Failed to update announcement")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, item)
}

func HandleDeleteAnnouncement(w http.ResponseWriter, r *http.Request) {
	if err := DeleteAnnouncement(r.PathValue("id")); err != nil {
		handleServiceError(w, err, "Failed to delete announcement")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, map[string]any{"success": true})
}

// ─── Students ────────────────────────────────────────────────────────────────

func HandleListStudents(w http.ResponseWriter, r *http.Request) {
	items, err := ListStudents()
	if err != nil {
		handleServiceError(w, err, "Failed to load students")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, AdminStudentsResponse{
		Success:  true,
		Students: items,
	})
}

func HandleCreateStudent(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[StudentUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := CreateStudent(req)
	if err != nil {
		handleServiceError(w, err, "Failed to create student")
		return
	}
	_ = helpers.Encode(w, r, http.StatusCreated, item)
}

func HandleUpdateStudent(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[StudentUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := UpdateStudent(r.PathValue("id"), req)
	if err != nil {
		handleServiceError(w, err, "Failed to update student")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, item)
}

func HandleDeleteStudent(w http.ResponseWriter, r *http.Request) {
	if err := DeleteStudent(r.PathValue("id")); err != nil {
		handleServiceError(w, err, "Failed to delete student")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, map[string]any{"success": true})
}

// ─── Professors ──────────────────────────────────────────────────────────────

func HandleListProfessors(w http.ResponseWriter, r *http.Request) {
	items, err := ListProfessors()
	if err != nil {
		handleServiceError(w, err, "Failed to load professors")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, AdminProfessorsResponse{
		Success:    true,
		Professors: items,
	})
}

func HandleCreateProfessor(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[ProfessorUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := CreateProfessor(req)
	if err != nil {
		handleServiceError(w, err, "Failed to create professor")
		return
	}
	_ = helpers.Encode(w, r, http.StatusCreated, item)
}

func HandleUpdateProfessor(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[ProfessorUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := UpdateProfessor(r.PathValue("id"), req)
	if err != nil {
		handleServiceError(w, err, "Failed to update professor")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, item)
}

func HandleDeleteProfessor(w http.ResponseWriter, r *http.Request) {
	if err := DeleteProfessor(r.PathValue("id")); err != nil {
		handleServiceError(w, err, "Failed to delete professor")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, map[string]any{"success": true})
}

// ─── Library ─────────────────────────────────────────────────────────────────

func HandleListLibrary(w http.ResponseWriter, r *http.Request) {
	items, err := ListLibrary()
	if err != nil {
		handleServiceError(w, err, "Failed to load library items")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, map[string]any{
		"success": true,
		"items":   items,
	})
}

func HandleCreateLibraryItem(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[LibraryUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := CreateLibraryItem(req)
	if err != nil {
		handleServiceError(w, err, "Failed to create library item")
		return
	}
	_ = helpers.Encode(w, r, http.StatusCreated, item)
}

func HandleUpdateLibraryItem(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.Decode[LibraryUpsertRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, err := UpdateLibraryItem(r.PathValue("id"), req)
	if err != nil {
		handleServiceError(w, err, "Failed to update library item")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, item)
}

func HandleDeleteLibraryItem(w http.ResponseWriter, r *http.Request) {
	if err := DeleteLibraryItem(r.PathValue("id")); err != nil {
		handleServiceError(w, err, "Failed to delete library item")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, map[string]any{"success": true})
}
