package auth

import (
	"errors"
	"karary/app/helpers"
	"karary/app/security"
	"net/http"
)

// HandleLogin handles POST /api/auth/login.
func HandleLogin(w http.ResponseWriter, r *http.Request) {
	req, err := helpers.DecodeValid[LoginRequest](r)
	if err != nil {
		helpers.RespondWithError(w, http.StatusBadRequest, err.Error())
		return
	}

	resp, err := Login(req)
	if err != nil {
		respondAuthError(w, err)
		return
	}

	security.SetAuthCookies(w, r, resp.AccessToken, resp.RefreshToken)
	respond(w, r, resp)
}

// HandleRefresh handles POST /api/auth/refresh.
func HandleRefresh(w http.ResponseWriter, r *http.Request) {
	resp, err := RefreshAccessToken(security.ExtractRefreshToken(r))
	if err != nil {
		security.ClearAuthCookies(w, r)
		helpers.RespondWithError(w, http.StatusUnauthorized, err.Error())
		return
	}

	security.SetAuthCookies(w, r, resp.AccessToken, "")
	respond(w, r, resp)
}

// HandleLogout handles POST /api/auth/logout. Revocation is best-effort; cookies are always cleared.
func HandleLogout(w http.ResponseWriter, r *http.Request) {
	_ = Logout(security.ExtractRefreshToken(r))
	security.ClearAuthCookies(w, r)
	respond(w, r, LogoutResponse{Success: true, Message: "Logged out successfully"})
}

// HandleMe handles GET /api/auth/me.
func HandleMe(w http.ResponseWriter, r *http.Request) {
	claims, ok := security.UserFromContext(r.Context())
	if !ok || claims == nil || claims.UserId == "" {
		helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
		return
	}

	user, err := GetCurrentUser(claims.UserId)
	if err != nil {
		if errors.Is(err, helpers.ErrAccountDisabled) || errors.Is(err, helpers.ErrUserNotFound) {
			security.ClearAuthCookies(w, r)
		}
		respondAuthError(w, err)
		return
	}

	respond(w, r, MeResponse{Success: true, User: user})
}

func respondAuthError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, helpers.ErrInvalidCredentials), errors.Is(err, helpers.ErrUserNotFound):
		helpers.RespondWithError(w, http.StatusUnauthorized, err.Error())
	case errors.Is(err, helpers.ErrAccountDisabled):
		helpers.RespondWithError(w, http.StatusForbidden, err.Error())
	default:
		helpers.RespondWithError(w, http.StatusInternalServerError, "Internal server error")
	}
}

func respond(w http.ResponseWriter, r *http.Request, v any) {
	if err := helpers.Encode(w, r, http.StatusOK, v); err != nil {
		helpers.RespondWithError(w, http.StatusInternalServerError, "Error encoding response")
	}
}
