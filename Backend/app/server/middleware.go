package server

import (
	"karary/app/helpers"
	"karary/app/security"
	"net/http"
	"strings"
)

// AuthMiddleware validates the JWT and injects claims into the request context.
func AuthMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tokenStr, ok := security.ExtractAccessToken(r)
		if !ok {
			helpers.RespondWithError(w, http.StatusUnauthorized, "Missing or invalid authentication token")
			return
		}
		claims, err := security.ValidateToken(tokenStr)
		if err != nil {
			helpers.RespondWithError(w, http.StatusUnauthorized, "Invalid or expired token")
			return
		}
		ctx := security.ContextWithUser(r.Context(), claims)
		next(w, r.WithContext(ctx))
	}
}

// RoleMiddleware ensures the authenticated user holds one of the allowed roles.
func RoleMiddleware(roles ...string) func(http.HandlerFunc) http.HandlerFunc {
	return func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			claims, ok := security.UserFromContext(r.Context())
			if !ok || claims == nil {
				helpers.RespondWithError(w, http.StatusUnauthorized, "Authentication required")
				return
			}
			for _, role := range roles {
				if strings.EqualFold(claims.Role, role) {
					next(w, r)
					return
				}
			}
			helpers.RespondWithError(w, http.StatusForbidden, "Forbidden: insufficient role permissions")
		}
	}
}
