package main

import (
	"fmt"
	"log"

	"karary/app/config"
	"karary/app/database"
)

func main() {
	cfg, err := config.Load(".env", "../.env")
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}
	if err := database.InitDB(cfg.DBDsn); err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	if err := database.Seed(database.DB); err != nil {
		log.Fatalf("Seed failed: %v", err)
	}
	fmt.Println("Successfully seeded Karary University portal database!")
}
