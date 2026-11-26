package auth

import (
	"errors"
	"karary/app/database"
	"karary/app/helpers"
	"time"

	"gorm.io/gorm"
)

func GetUserByID(id string) (*User, error) {
	var user User
	result := database.DB.First(&user, "id = ?", id)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, result.Error
	}
	return &user, nil
}

func GetStudentScope(userID string) (collegeID, batchNumber string) {
	var s Student
	if err := database.DB.Preload("Batch").First(&s, "id = ?", userID).Error; err != nil {
		return "", ""
	}
	collegeID = s.CollegeID
	batchNumber = s.BatchNumber
	if s.Batch != nil {
		if collegeID == "" {
			collegeID = s.Batch.CollegeID
		}
		if batchNumber == "" {
			batchNumber = s.Batch.BatchNumber
		}
	}
	return collegeID, batchNumber
}

func GetProfessorCollege(userID string) string {
	var p Professor
	if err := database.DB.First(&p, "id = ?", userID).Error; err != nil {
		return ""
	}
	return p.CollegeID
}

func CreateRefreshToken(userID string, tokenHash string, expiresAt time.Time) error {
	record := &RefreshToken{
		ID:        tokenHash,
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: expiresAt,
		Revoked:   false,
	}
	return database.DB.Create(record).Error
}

func GetValidRefreshToken(tokenHash string) (*RefreshToken, error) {
	var rt RefreshToken
	result := database.DB.Where("token_hash = ? AND revoked = ? AND expires_at > ?", tokenHash, false, time.Now()).First(&rt)
	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrRecordNotFound) {
			return nil, helpers.ErrRefreshTokenNotFound
		}
		return nil, result.Error
	}
	return &rt, nil
}

func RevokeRefreshToken(tokenHash string) error {
	result := database.DB.Model(&RefreshToken{}).
		Where("token_hash = ?", tokenHash).
		Update("revoked", true)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return helpers.ErrRefreshTokenRevoked
	}
	return nil
}
