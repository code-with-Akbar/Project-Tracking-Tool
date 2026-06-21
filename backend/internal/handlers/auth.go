package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/hassan-akbar/projectflow/internal/middleware"
	"github.com/hassan-akbar/projectflow/internal/models"
	"github.com/hassan-akbar/projectflow/internal/services"
)

type AuthHandler struct {
	svc *services.AuthService
}

func NewAuthHandler(svc *services.AuthService) *AuthHandler {
	return &AuthHandler{svc: svc}
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req models.RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request body")
		return
	}
	resp, err := h.svc.Register(req)
	if err != nil {
		Error(w, http.StatusBadRequest, err.Error())
		return
	}
	Created(w, resp)
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req models.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request body")
		return
	}
	resp, err := h.svc.Login(req)
	if err != nil {
		Error(w, http.StatusUnauthorized, err.Error())
		return
	}
	OK(w, resp)
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	OK(w, map[string]interface{}{
		"user_id":      middleware.GetUserID(r),
		"workspace_id": middleware.GetWorkspaceID(r),
		"role":         r.Context().Value(middleware.RoleKey),
	})
}
