package auth

import (
	"karary/app/database"
)

// ----*Models of auth package (aliased to canonical database models)*----
type User = database.User
type Student = database.Student
type Professor = database.Professor
type RefreshToken = database.RefreshToken

// ----*DTOs of auth package*----

// LoginRequest is the payload for POST /api/auth/login.
type LoginRequest struct {
	UserID   string `json:"userId"`
	Password string `json:"password"`
}

// LoginResponse is the payload returned by POST /api/auth/login.
// Tokens are marked json:"-" so they are transmitted exclusively via HttpOnly cookies.
type LoginResponse struct {
	Success      bool          `json:"success"`
	AccessToken  string        `json:"-"`
	RefreshToken string        `json:"-"`
	ExpiresIn    int64         `json:"expiresIn"`
	User         *UserResponse `json:"user,omitempty"`
}

// RefreshResponse is the payload returned by POST /api/auth/refresh.
type RefreshResponse struct {
	Success     bool          `json:"success"`
	AccessToken string        `json:"-"`
	ExpiresIn   int64         `json:"expiresIn"`
	User        *UserResponse `json:"user,omitempty"`
}

// MeResponse is the payload returned by GET /api/auth/me.
type MeResponse struct {
	Success bool          `json:"success"`
	User    *UserResponse `json:"user"`
}

// LogoutResponse is the payload returned by POST /api/auth/logout.
type LogoutResponse struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
}

// UserResponse is the public user representation returned in auth responses.
type UserResponse struct {
	ID           string `json:"id"`
	Role         string `json:"role"`
	FullName     string `json:"fullName"`
	FullNameEn   string `json:"fullNameEn,omitempty"`
	Email        string `json:"email,omitempty"`
	Department   string `json:"department,omitempty"`
	UniversityID string `json:"universityId"`
	College      string `json:"college,omitempty"`
	Batch        string `json:"batch,omitempty"`
}

// NewUserResponse maps a User model and optional scope fields to its public response.
func NewUserResponse(u *User, college, batch string) *UserResponse {
	univID := u.UniversityID
	if univID == "" {
		univID = "KU"
	}
	if college == "" {
		college = u.CollegeID
	}
	return &UserResponse{
		ID:           u.ID,
		Role:         u.Role,
		FullName:     u.FullName,
		FullNameEn:   u.FullNameEn,
		Email:        u.Email,
		Department:   u.Department,
		UniversityID: univID,
		College:      college,
		Batch:        batch,
	}
}
