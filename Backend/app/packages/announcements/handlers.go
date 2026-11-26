package announcements

import (
	"karary/app/helpers"
	"karary/app/security"
	"net/http"
)

// HandleListAnnouncements handles GET /api/announcements.
// Filters announcements strictly from DB-stored college and batch of the authenticated user.
func HandleListAnnouncements(w http.ResponseWriter, r *http.Request) {
	claims, ok := security.UserFromContext(r.Context())
	if !ok || claims == nil || claims.UserId == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}

	items, err := GetScopedAnnouncements(claims.UserId, claims.Role)
	if err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to load announcements")
		return
	}
	_ = helpers.Encode(w, r, http.StatusOK, AnnouncementsListResponse{
		Success:       true,
		Announcements: items,
	})
}
