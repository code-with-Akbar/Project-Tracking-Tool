package db

import (
	"database/sql"
	"fmt"
	"log"

	_ "github.com/lib/pq"
	"github.com/hassan-akbar/projectflow/internal/config"
)

func Connect(cfg *config.Config) *sql.DB {
	var dsn string
	if cfg.DB.Password == "" {
		// Unix socket or trust auth
		if cfg.DB.Host[0] == '/' {
			dsn = fmt.Sprintf("host=%s port=%s user=%s dbname=%s sslmode=disable",
				cfg.DB.Host, cfg.DB.Port, cfg.DB.User, cfg.DB.Name)
		} else {
			dsn = fmt.Sprintf("host=%s port=%s user=%s dbname=%s sslmode=disable",
				cfg.DB.Host, cfg.DB.Port, cfg.DB.User, cfg.DB.Name)
		}
	} else {
		dsn = fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
			cfg.DB.Host, cfg.DB.Port, cfg.DB.User, cfg.DB.Password, cfg.DB.Name)
	}

	db, err := sql.Open("postgres", dsn)
	if err != nil {
		log.Fatalf("Failed to open database: %v", err)
	}

	if err := db.Ping(); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(5)

	log.Println("✅ Database connected")
	return db
}
