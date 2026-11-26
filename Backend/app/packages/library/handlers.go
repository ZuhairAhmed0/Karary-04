package library

import (
	"karary/app/helpers"
	"net/http"
)

// HandleListLibrary handles GET /api/library?category=&q=.
func HandleListLibrary(w http.ResponseWriter, r *http.Request) {
	category := r.URL.Query().Get("category")
	q := r.URL.Query().Get("q")

	items, err := SearchItems(category, q)
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to load library items")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, LibraryListResponse{
		Success: true,
		Items:   items,
	})
}

// HandleGetLibraryItem handles GET /api/library/{id}.
func HandleGetLibraryItem(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	item, err := GetItemByID(id)
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to load library item")
		return
	}
	if item == nil {
		helpers.RespondWithCodedError(w, http.StatusNotFound, "NOT_FOUND", "Library item not found")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, item)
}
