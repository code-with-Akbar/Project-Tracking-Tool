package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gorilla/mux"
	"github.com/hassan-akbar/projectflow/internal/middleware"
	"github.com/hassan-akbar/projectflow/internal/models"
	"github.com/hassan-akbar/projectflow/internal/services"
)

type TicketHandler struct {
	svc *services.TicketService
}

func NewTicketHandler(svc *services.TicketService) *TicketHandler {
	return &TicketHandler{svc: svc}
}

func (h *TicketHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	wsID := middleware.GetWorkspaceID(r)
	filters := map[string]string{
		"status":     r.URL.Query().Get("status"),
		"priority":   r.URL.Query().Get("priority"),
		"project_id": r.URL.Query().Get("project_id"),
	}
	tickets, err := h.svc.GetAll(wsID, filters)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, tickets)
}

func (h *TicketHandler) Create(w http.ResponseWriter, r *http.Request) {
	wsID := middleware.GetWorkspaceID(r)
	userID := middleware.GetUserID(r)
	var req models.CreateTicketRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	ticket, err := h.svc.Create(wsID, req, userID)
	if err != nil {
		Error(w, http.StatusBadRequest, err.Error())
		return
	}
	Created(w, ticket)
}

func (h *TicketHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	var req models.UpdateTicketRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	ticket, err := h.svc.Update(id, req)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, ticket)
}

func (h *TicketHandler) AddComment(w http.ResponseWriter, r *http.Request) {
	ticketID := mux.Vars(r)["id"]
	userID := middleware.GetUserID(r)
	var req models.CreateCommentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	comment, err := h.svc.AddComment(ticketID, req, userID, "Ahmed Khan", "AK")
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	Created(w, comment)
}
