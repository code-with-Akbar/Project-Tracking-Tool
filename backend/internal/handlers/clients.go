package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gorilla/mux"
	"github.com/hassan-akbar/projectflow/internal/middleware"
	"github.com/hassan-akbar/projectflow/internal/models"
	"github.com/hassan-akbar/projectflow/internal/services"
)

type ClientHandler struct {
	svc *services.ClientService
}

func NewClientHandler(svc *services.ClientService) *ClientHandler {
	return &ClientHandler{svc: svc}
}

func (h *ClientHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	wsID := middleware.GetWorkspaceID(r)
	clients, err := h.svc.GetAll(wsID)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, clients)
}

func (h *ClientHandler) Create(w http.ResponseWriter, r *http.Request) {
	wsID := middleware.GetWorkspaceID(r)
	var req models.CreateClientRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	client, err := h.svc.Create(wsID, req)
	if err != nil {
		Error(w, http.StatusBadRequest, err.Error())
		return
	}
	Created(w, client)
}

func (h *ClientHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	wsID := middleware.GetWorkspaceID(r)
	var req models.UpdateClientRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	client, err := h.svc.Update(id, wsID, req)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, client)
}

func (h *ClientHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	wsID := middleware.GetWorkspaceID(r)
	if err := h.svc.Delete(id, wsID); err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, map[string]bool{"success": true})
}
