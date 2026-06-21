package router

import (
	"net/http"

	"github.com/gorilla/mux"
	"github.com/rs/cors"
	"github.com/hassan-akbar/projectflow/internal/handlers"
	"github.com/hassan-akbar/projectflow/internal/middleware"
	"github.com/hassan-akbar/projectflow/internal/services"
)

type Handlers struct {
	Auth      *handlers.AuthHandler
	Projects  *handlers.ProjectHandler
	Milestones *handlers.MilestoneHandler
	Invoices  *handlers.InvoiceHandler
	Clients   *handlers.ClientHandler
	Tickets   *handlers.TicketHandler
}

func New(h *Handlers, authSvc *services.AuthService, corsOrigins []string) http.Handler {
	r := mux.NewRouter()
	r.Use(loggingMiddleware)

	api := r.PathPrefix("/api").Subrouter()

	// Public routes
	api.HandleFunc("/health", healthCheck).Methods("GET")
	api.HandleFunc("/auth/register", h.Auth.Register).Methods("POST")
	api.HandleFunc("/auth/login", h.Auth.Login).Methods("POST")

	// Protected routes
	protected := api.NewRoute().Subrouter()
	protected.Use(middleware.Auth(authSvc))

	protected.HandleFunc("/auth/me", h.Auth.Me).Methods("GET")

	// Projects
	protected.HandleFunc("/projects", h.Projects.GetAll).Methods("GET")
	protected.HandleFunc("/projects", h.Projects.Create).Methods("POST")
	protected.HandleFunc("/projects/{id}", h.Projects.GetByID).Methods("GET")
	protected.HandleFunc("/projects/{id}", h.Projects.Update).Methods("PUT")
	protected.HandleFunc("/projects/{id}", h.Projects.Delete).Methods("DELETE")
	protected.HandleFunc("/projects/{id}/costs", h.Projects.AddCost).Methods("POST")
	protected.HandleFunc("/projects/{id}/costs/{costId}", h.Projects.DeleteCost).Methods("DELETE")

	// Milestones
	protected.HandleFunc("/projects/{projectId}/milestones", h.Milestones.GetByProject).Methods("GET")
	protected.HandleFunc("/projects/{projectId}/milestones", h.Milestones.Create).Methods("POST")
	protected.HandleFunc("/milestones/{id}", h.Milestones.Update).Methods("PUT")
	protected.HandleFunc("/milestones/{id}/close", h.Milestones.Close).Methods("POST")
	protected.HandleFunc("/milestones/{milestoneId}/gates", h.Milestones.AddGate).Methods("POST")
	protected.HandleFunc("/gates/{gateId}", h.Milestones.UpdateGate).Methods("PUT")
	protected.HandleFunc("/gates/{gateId}", h.Milestones.DeleteGate).Methods("DELETE")

	// Invoices
	protected.HandleFunc("/invoices", h.Invoices.GetAll).Methods("GET")
	protected.HandleFunc("/invoices/{id}", h.Invoices.Update).Methods("PUT")

	// Clients
	protected.HandleFunc("/clients", h.Clients.GetAll).Methods("GET")
	protected.HandleFunc("/clients", h.Clients.Create).Methods("POST")
	protected.HandleFunc("/clients/{id}", h.Clients.Update).Methods("PUT")
	protected.HandleFunc("/clients/{id}", h.Clients.Delete).Methods("DELETE")

	// Tickets
	protected.HandleFunc("/tickets", h.Tickets.GetAll).Methods("GET")
	protected.HandleFunc("/tickets", h.Tickets.Create).Methods("POST")
	protected.HandleFunc("/tickets/{id}", h.Tickets.Update).Methods("PUT")
	protected.HandleFunc("/tickets/{id}/comments", h.Tickets.AddComment).Methods("POST")

	// CORS
	c := cors.New(cors.Options{
		AllowedOrigins:   corsOrigins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Authorization", "Content-Type"},
		AllowCredentials: true,
	})

	return c.Handler(r)
}

func healthCheck(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Write([]byte(`{"status":"ok","service":"projectflow-api"}`))
}

func loggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		next.ServeHTTP(w, r)
	})
}
