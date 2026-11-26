package auth

import (
	"karary/app/helpers"
	"karary/app/security"
	"strings"
	"time"
)

// Login authenticates a user and issues an access token and a refresh token.
func Login(req LoginRequest) (*LoginResponse, error) {
	user, err := GetUserByID(strings.TrimSpace(req.UserID))
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if user == nil || !security.VerifyPasswordOrPin(req.Password, user.PasswordHash) {
		return nil, helpers.ErrInvalidCredentials
	}
	if !user.IsActive {
		return nil, helpers.ErrAccountDisabled
	}

	accessToken, err := issueAccessToken(user)
	if err != nil {
		return nil, err
	}

	plainRefresh, refreshHash, err := security.GenerateRefreshToken()
	if err != nil {
		return nil, helpers.ErrGenerateToken
	}
	if err := CreateRefreshToken(user.ID, refreshHash, time.Now().Add(security.RefreshDuration)); err != nil {
		return nil, helpers.ErrPersistToken
	}

	return &LoginResponse{
		Success:      true,
		AccessToken:  accessToken,
		RefreshToken: plainRefresh,
		ExpiresIn:    accessExpiresIn(),
		User:         buildUserResponse(user),
	}, nil
}

// RefreshAccessToken validates the refresh token and issues a new access token.
func RefreshAccessToken(plainRefreshToken string) (*RefreshResponse, error) {
	plainRefreshToken = strings.TrimSpace(plainRefreshToken)
	if plainRefreshToken == "" {
		return nil, helpers.ErrMissingRefreshToken
	}

	rt, err := GetValidRefreshToken(security.HashToken(plainRefreshToken))
	if err != nil {
		return nil, helpers.ErrInvalidRefreshToken
	}

	user, err := loadActiveUser(rt.UserID)
	if err != nil {
		return nil, err
	}

	accessToken, err := issueAccessToken(user)
	if err != nil {
		return nil, err
	}

	return &RefreshResponse{
		Success:     true,
		AccessToken: accessToken,
		ExpiresIn:   accessExpiresIn(),
		User:        buildUserResponse(user),
	}, nil
}

// Logout revokes the provided refresh token.
func Logout(plainRefreshToken string) error {
	plainRefreshToken = strings.TrimSpace(plainRefreshToken)
	if plainRefreshToken == "" {
		return helpers.ErrMissingRefreshToken
	}
	return RevokeRefreshToken(security.HashToken(plainRefreshToken))
}

// GetCurrentUser returns the public profile of an active user.
func GetCurrentUser(userID string) (*UserResponse, error) {
	user, err := loadActiveUser(userID)
	if err != nil {
		return nil, err
	}
	return buildUserResponse(user), nil
}

func loadActiveUser(userID string) (*User, error) {
	user, err := GetUserByID(strings.TrimSpace(userID))
	if err != nil {
		return nil, helpers.ClassifyDBError(err)
	}
	if user == nil {
		return nil, helpers.ErrUserNotFound
	}
	if !user.IsActive {
		return nil, helpers.ErrAccountDisabled
	}
	return user, nil
}

func issueAccessToken(user *User) (string, error) {
	token, err := security.GenerateToken(user.ID, user.Role, []string(user.Permissions))
	if err != nil {
		return "", helpers.ErrGenerateToken
	}
	return token, nil
}

func accessExpiresIn() int64 {
	return int64(security.AccessDuration.Seconds())
}

func buildUserResponse(user *User) *UserResponse {
	var college, batch string
	switch strings.ToLower(user.Role) {
	case security.RoleStudent:
		college, batch = GetStudentScope(user.ID)
	case security.RoleProfessor:
		college = GetProfessorCollege(user.ID)
	}
	return NewUserResponse(user, college, batch)
}
