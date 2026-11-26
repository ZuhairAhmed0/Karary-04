package profile

import (
	"errors"
	"karary/app/helpers"
	"karary/app/security"
	"net/http"
)

// HandleGetProfile handles GET /api/profile for student, professor, and admin accounts.
func HandleGetProfile(w http.ResponseWriter, r *http.Request) {
	claims, ok := security.UserFromContext(r.Context())
	if !ok || claims == nil || claims.UserId == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}

	resp, err := GetProfile(claims.UserId, claims.Role)
	if err != nil {
		if errors.Is(err, helpers.ErrUserNotFound) {
			helpers.RespondWithError(w, http.StatusNotFound, err.Error())
			return
		}
		helpers.RespondWithError(w, http.StatusInternalServerError, "Failed to retrieve profile")
		return
	}

	if err := helpers.Encode(w, r, http.StatusOK, resp); err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Error encoding response")
	}
}
