package helpers

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
)

// ErrorResponse represents a standardized error format consumed by the frontend.
type ErrorResponse struct {
	Success bool   `json:"success"`
	Error   string `json:"error"`
	Message string `json:"message"`
	Code    string `json:"code,omitempty"`
}

// RespondWithError writes a standardized JSON error to the response.
func RespondWithError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(ErrorResponse{
		Success: false,
		Error:   message,
		Message: message,
	})
}

// RespondWithCodedError writes a standardized JSON error with a machine-readable code.
func RespondWithCodedError(w http.ResponseWriter, status int, code, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(ErrorResponse{
		Success: false,
		Error:   message,
		Message: message,
		Code:    code,
	})
}

// ─── Auth & User Errors ───────────────────────────────────────────────────────
var (
	ErrUserNotFound           = errors.New("Account not found")
	ErrEmailAlreadyRegistered = errors.New("Email is already registered")
	ErrUserIDAlreadyTaken     = errors.New("User ID is already in use")
	ErrAccountDisabled        = errors.New("account is disabled")
	ErrMissingRequiredFields  = errors.New("Full Name, Email, Password, and Role are required")
	ErrPasswordTooShort       = errors.New("Password must be at least 6 characters")
	ErrPasswordHashFailed     = errors.New("failed to hash password")
	ErrMissingCredentials     = errors.New("missing userId or password")
	ErrInvalidCredentials     = errors.New("Invalid credentials")
	ErrGenerateToken          = errors.New("error generating token")
	ErrPersistToken           = errors.New("error persisting token")
	ErrMissingRefreshToken    = errors.New("refresh token is required")
	ErrInvalidRefreshToken    = errors.New("invalid or expired refresh token")
	ErrRefreshTokenNotFound   = errors.New("refresh token not found or expired")
	ErrRefreshTokenRevoked    = errors.New("refresh token not found")
	ErrForbidden              = errors.New("access forbidden for this role")
)

// ─── Database Errors ──────────────────────────────────────────────────────────
var (
	ErrDatabaseBusy = errors.New("database is currently busy")
	ErrDatabaseDown = errors.New("database is failing or down")
)

// ─── Domain / Resource Errors ─────────────────────────────────────────────────
var (
	ErrCourseNotFound         = errors.New("course not found")
	ErrStudentNotFound        = errors.New("student profile not found")
	ErrAssignmentNameRequired = errors.New("assignment name is required")
	ErrNotFound               = errors.New("resource not found")
	ErrDuplicateID            = errors.New("duplicate ID")
)

// ─── Object Storage (Garage/S3) Errors ───────────────────────────────────────
var (
	ErrStorageNotReady  = errors.New("garage storage client is not initialized")
	ErrStorageDown      = errors.New("garage storage is currently unavailable")
	ErrMaterialNotFound = errors.New("course material not found")
	ErrInvalidFileName  = errors.New("invalid or empty file name")
)

// ClassifyDBError maps a raw database error to a standardized helper error.
func ClassifyDBError(err error) error {
	msg := strings.ToLower(err.Error())
	switch {
	case strings.Contains(msg, "busy"), strings.Contains(msg, "locked"):
		return ErrDatabaseBusy
	case strings.Contains(msg, "connection"), strings.Contains(msg, "no such host"),
		strings.Contains(msg, "timeout"), strings.Contains(msg, "refused"),
		strings.Contains(msg, "eof"), strings.Contains(msg, "broken pipe"):
		return ErrDatabaseDown
	default:
		return ErrDatabaseDown
	}
}

// ClassifyStorageError maps a raw Garage/S3 error to a standardized helper error.
func ClassifyStorageError(err error) error {
	msg := strings.ToLower(err.Error())
	switch {
	case strings.Contains(msg, "no such key"), strings.Contains(msg, "not found"),
		strings.Contains(msg, "nosuchkey"):
		return ErrMaterialNotFound
	case strings.Contains(msg, "connection"), strings.Contains(msg, "no such host"),
		strings.Contains(msg, "timeout"), strings.Contains(msg, "refused"),
		strings.Contains(msg, "eof"), strings.Contains(msg, "broken pipe"),
		strings.Contains(msg, "i/o timeout"), strings.Contains(msg, "server error"),
		strings.Contains(msg, "503"), strings.Contains(msg, "502"):
		return ErrStorageDown
	default:
		return ErrStorageDown
	}
}
