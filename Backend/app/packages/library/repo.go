package library

import (
	"errors"
	"karary/app/database"
	"strings"

	"gorm.io/gorm"
)

func MapLibraryItem(item database.LibraryItem) LibraryItemResponse {
	return LibraryItemResponse{
		ID:       item.ID,
		Category: item.Category,
		Title:    item.Title,
		TitleAr:  item.TitleAr,
		Author:   item.Author,
		Year:     item.Year,
		Language: item.Language,
		Format:   item.Format,
		URL:      item.URL,
	}
}

func SearchItems(category, query string) ([]LibraryItemResponse, error) {
	db := database.DB.Model(&database.LibraryItem{})
	cat := strings.TrimSpace(strings.ToLower(category))
	if cat != "" && cat != "all" {
		db = db.Where("LOWER(category) = ?", cat)
	}
	q := strings.TrimSpace(query)
	if q != "" {
		like := "%" + q + "%"
		db = db.Where("title ILIKE ? OR title_ar ILIKE ? OR author ILIKE ?", like, like, like)
	}

	var rows []database.LibraryItem
	if err := db.Order("created_at DESC, id ASC").Find(&rows).Error; err != nil {
		return nil, err
	}

	out := make([]LibraryItemResponse, 0, len(rows))
	for _, r := range rows {
		out = append(out, MapLibraryItem(r))
	}
	return out, nil
}

func GetItemByID(id string) (*LibraryItemResponse, error) {
	var row database.LibraryItem
	if err := database.DB.First(&row, "id = ?", strings.TrimSpace(id)).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	mapped := MapLibraryItem(row)
	return &mapped, nil
}
