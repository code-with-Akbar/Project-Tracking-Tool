package main

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"

	_ "github.com/lib/pq"
	"github.com/hassan-akbar/projectflow/internal/config"
	"github.com/hassan-akbar/projectflow/internal/handlers"
	"github.com/hassan-akbar/projectflow/internal/router"
	"github.com/hassan-akbar/projectflow/internal/services"
)

func main() {
	cfg := config.Load()

	// Connect DB
	db := connectDB(cfg)
	defer db.Close()

	// Run migrations
	if err := runMigrations(db); err != nil {
		log.Fatalf("Migration failed: %v", err)
	}
	log.Println("✅ Migrations applied")

	// Init services
	authSvc := services.NewAuthService(db, cfg.JWT.Secret, cfg.JWT.Expiry)
	projectSvc := services.NewProjectService(db)
	milestoneSvc := services.NewMilestoneService(db)
	invoiceSvc := services.NewInvoiceService(db)
	clientSvc := services.NewClientService(db)
	ticketSvc := services.NewTicketService(db)
	costSvc := services.NewCostService(db)

	// Init handlers
	h := &router.Handlers{
		Auth:       handlers.NewAuthHandler(authSvc),
		Projects:   handlers.NewProjectHandler(projectSvc, costSvc),
		Milestones: handlers.NewMilestoneHandler(milestoneSvc),
		Invoices:   handlers.NewInvoiceHandler(invoiceSvc),
		Clients:    handlers.NewClientHandler(clientSvc),
		Tickets:    handlers.NewTicketHandler(ticketSvc),
	}

	// Parse CORS origins
	origins := strings.Split(cfg.CORSOrigins[0], ",")

	// Build router
	httpRouter := router.New(h, authSvc, origins)

	addr := fmt.Sprintf(":%s", cfg.Port)
	log.Printf("🚀 ProjectFlow API starting on http://localhost%s", addr)
	log.Printf("📊 Environment: %s", cfg.Env)
	log.Printf("🗄️  Database: %s@%s/%s", cfg.DB.User, cfg.DB.Host, cfg.DB.Name)

	if err := http.ListenAndServe(addr, httpRouter); err != nil {
		log.Fatalf("Server failed: %v", err)
	}
}

func connectDB(cfg *config.Config) *sql.DB {
	var dsn string
	if cfg.DB.Password == "" {
		dsn = fmt.Sprintf("host=%s port=%s user=%s dbname=%s sslmode=disable",
			cfg.DB.Host, cfg.DB.Port, cfg.DB.User, cfg.DB.Name)
	} else {
		dsn = fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
			cfg.DB.Host, cfg.DB.Port, cfg.DB.User, cfg.DB.Password, cfg.DB.Name)
	}
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		log.Fatalf("Cannot open DB: %v", err)
	}
	if err := db.Ping(); err != nil {
		log.Fatalf("Cannot connect to DB: %v", err)
	}
	log.Println("✅ Connected to PostgreSQL")
	return db
}

func runMigrations(db *sql.DB) error {
	schemaFile := "database/schema.sql"
	data, err := os.ReadFile(schemaFile)
	if err != nil {
		// Try relative to binary location
		log.Printf("Warning: schema.sql not found at %s, skipping migrations", schemaFile)
		return nil
	}
	_, err = db.Exec(string(data))
	return err
}
