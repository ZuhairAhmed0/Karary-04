package library

type LibraryItemResponse struct {
	ID       string `json:"id"`
	Category string `json:"category"`
	Title    string `json:"title"`
	TitleAr  string `json:"titleAr,omitempty"`
	Author   string `json:"author"`
	Year     int    `json:"year"`
	Language string `json:"language"`
	Format   string `json:"format"`
	URL      string `json:"url"`
}

type LibraryListResponse struct {
	Success bool                  `json:"success"`
	Items   []LibraryItemResponse `json:"items"`
}
