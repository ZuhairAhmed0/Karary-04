package security

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// Standard roles in Karary.
const (
	RoleStudent   = "student"
	RoleProfessor = "professor"
	RoleAdmin     = "admin"
)

// HttpOnly cookie names and paths used to transport the tokens.
const (
	AccessTokenCookie  = "karary_access_token"
	RefreshTokenCookie = "karary_refresh_token"

	accessCookiePath  = "/api"
	refreshCookiePath = "/api/auth"
)

// Package-level JWT settings initialized at startup.
var (
	JWTKey          []byte
	AccessDuration  time.Duration
	RefreshDuration time.Duration

	// SecureCookies forces the Secure flag on auth cookies (enable in production).
	SecureCookies bool
)

// InitJWT configures the JWT secret key and token durations.
func InitJWT(key []byte, accessDuration, refreshDuration time.Duration) {
	JWTKey = key
	AccessDuration = accessDuration
	RefreshDuration = refreshDuration
}

// ---------------------------------------------------------------------------
// Claims & context
// ---------------------------------------------------------------------------

type contextKey string

const UserContextKey contextKey = "user_claims"

// Claims holds the JWT payload for authenticated users.
type Claims struct {
	UserId      string   `json:"userId"`
	Role        string   `json:"role"`
	Permissions []string `json:"permissions,omitempty"`
}

type jwtClaims struct {
	Claims
	jwt.RegisteredClaims
}

// ContextWithUser stores claims in the request context.
func ContextWithUser(ctx context.Context, claims *Claims) context.Context {
	return context.WithValue(ctx, UserContextKey, claims)
}

// UserFromContext retrieves claims from the request context.
func UserFromContext(ctx context.Context) (*Claims, bool) {
	claims, ok := ctx.Value(UserContextKey).(*Claims)
	return claims, ok
}

// ---------------------------------------------------------------------------
// Access token (JWT)
// ---------------------------------------------------------------------------

// GenerateToken creates a signed access JWT for the given user.
func GenerateToken(userId, role string, permissions []string) (string, error) {
	now := time.Now()
	c := jwtClaims{
		Claims: Claims{UserId: userId, Role: role, Permissions: permissions},
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(now.Add(AccessDuration)),
			IssuedAt:  jwt.NewNumericDate(now),
		},
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, c).SignedString(JWTKey)
}

// ValidateToken parses and validates an access JWT.
func ValidateToken(tokenStr string) (*Claims, error) {
	c := &jwtClaims{}
	token, err := jwt.ParseWithClaims(tokenStr, c, func(token *jwt.Token) (any, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method")
		}
		return JWTKey, nil
	})
	if err != nil || !token.Valid {
		return nil, errors.New("invalid or expired token")
	}
	return &c.Claims, nil
}

// ---------------------------------------------------------------------------
// Refresh token (opaque, stored hashed in the DB)
// ---------------------------------------------------------------------------

// GenerateRefreshToken returns a random plaintext token and its SHA-256 hash.
func GenerateRefreshToken() (plaintext, hash string, err error) {
	b := make([]byte, 32)
	if _, err = rand.Read(b); err != nil {
		return "", "", err
	}
	plaintext = hex.EncodeToString(b)
	return plaintext, HashToken(plaintext), nil
}

// HashToken returns the SHA-256 hex digest of a token string.
func HashToken(plaintext string) string {
	sum := sha256.Sum256([]byte(plaintext))
	return hex.EncodeToString(sum[:])
}

// ---------------------------------------------------------------------------
// Token transport (HttpOnly cookies, with Bearer fallback for API clients)
// ---------------------------------------------------------------------------

// SetAuthCookies writes the access token and (when non-empty) the refresh token as HttpOnly cookies.
func SetAuthCookies(w http.ResponseWriter, r *http.Request, accessToken, refreshToken string) {
	if accessToken != "" {
		setCookie(w, r, AccessTokenCookie, accessToken, accessCookiePath, int(AccessDuration.Seconds()))
	}
	if refreshToken != "" {
		setCookie(w, r, RefreshTokenCookie, refreshToken, refreshCookiePath, int(RefreshDuration.Seconds()))
	}
}

// ClearAuthCookies expires both auth cookies.
func ClearAuthCookies(w http.ResponseWriter, r *http.Request) {
	setCookie(w, r, AccessTokenCookie, "", accessCookiePath, -1)
	setCookie(w, r, RefreshTokenCookie, "", refreshCookiePath, -1)
}

// ExtractAccessToken reads the access JWT from its cookie, falling back to the Authorization: Bearer header.
func ExtractAccessToken(r *http.Request) (string, bool) {
	if tok := readCookie(r, AccessTokenCookie); tok != "" {
		return tok, true
	}
	scheme, tok, ok := strings.Cut(r.Header.Get("Authorization"), " ")
	if !ok || !strings.EqualFold(scheme, "Bearer") || strings.TrimSpace(tok) == "" {
		return "", false
	}
	return strings.TrimSpace(tok), true
}

// ExtractRefreshToken reads the refresh token from its cookie.
func ExtractRefreshToken(r *http.Request) string {
	return readCookie(r, RefreshTokenCookie)
}

func setCookie(w http.ResponseWriter, r *http.Request, name, value, path string, maxAge int) {
	isSecure := SecureCookies || r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https")
	sameSite := http.SameSiteLaxMode
	if isSecure {
		sameSite = http.SameSiteNoneMode
	}
	c := &http.Cookie{
		Name:     name,
		Value:    value,
		Path:     path,
		MaxAge:   maxAge,
		HttpOnly: true,
		Secure:   isSecure,
		SameSite: sameSite,
	}
	if maxAge < 0 {
		c.Expires = time.Unix(0, 0)
	}
	http.SetCookie(w, c)
}

func readCookie(r *http.Request, name string) string {
	c, err := r.Cookie(name)
	if err != nil {
		return ""
	}
	return strings.TrimSpace(c.Value)
}
