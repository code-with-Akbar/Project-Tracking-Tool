package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gorilla/mux"
	"github.com/hassan-akbar/projectflow/internal/middleware"
	"github.com/hassan-akbar/projectflow/internal/models"
	"github.com/hassan-akbar/projectflow/internal/services"
)

type ProjectHandler struct {
	svc  *services.ProjectService
	cost *services.CostService
}

func NewProjectHandler(svc *services.ProjectService, cost *services.CostService) *ProjectHandler {
	return &ProjectHandler{svc: svc, cost: cost}
}

func (h *ProjectHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	wsID := middleware.GetWorkspaceID(r)
	projects, err := h.svc.GetAll(wsID)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, projects)
}

func (h *ProjectHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	wsID := middleware.GetWorkspaceID(r)
	project, err := h.svc.GetByID(id, wsID)
	if err != nil {
		Error(w, http.StatusNotFound, "project not found")
		return
	}
	OK(w, project)
}

func (h *ProjectHandler) Create(w http.ResponseWriter, r *http.Request) {
	wsID := middleware.GetWorkspaceID(r)
	var req models.CreateProjectRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	project, err := h.svc.Create(wsID, req)
	if err != nil {
		Error(w, http.StatusBadRequest, err.Error())
		return
	}
	Created(w, project)
}

func (h *ProjectHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	wsID := middleware.GetWorkspaceID(r)
	var req models.UpdateProjectRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	project, err := h.svc.Update(id, wsID, req)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, project)
}

func (h *ProjectHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	wsID := middleware.GetWorkspaceID(r)
	if err := h.svc.Delete(id, wsID); err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, map[string]bool{"success": true})
}

func (h *ProjectHandler) AddCost(w http.ResponseWriter, r *http.Request) {
	projectID := mux.Vars(r)["id"]
	var req models.CreateCostRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	cost, err := h.cost.Create(projectID, req)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	Created(w, cost)
}

func (h *ProjectHandler) DeleteCost(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	if err := h.cost.Delete(vars["costId"], vars["id"]); err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, map[string]bool{"success": true})
}
