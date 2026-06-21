package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gorilla/mux"
	"github.com/hassan-akbar/projectflow/internal/models"
	"github.com/hassan-akbar/projectflow/internal/services"
)

type MilestoneHandler struct {
	svc *services.MilestoneService
}

func NewMilestoneHandler(svc *services.MilestoneService) *MilestoneHandler {
	return &MilestoneHandler{svc: svc}
}

func (h *MilestoneHandler) GetByProject(w http.ResponseWriter, r *http.Request) {
	projectID := mux.Vars(r)["projectId"]
	milestones, err := h.svc.GetByProject(projectID)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, milestones)
}

func (h *MilestoneHandler) Create(w http.ResponseWriter, r *http.Request) {
	projectID := mux.Vars(r)["projectId"]
	var req models.CreateMilestoneRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	milestone, err := h.svc.Create(projectID, req)
	if err != nil {
		Error(w, http.StatusBadRequest, err.Error())
		return
	}
	Created(w, milestone)
}

func (h *MilestoneHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	var req models.UpdateMilestoneRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	milestone, err := h.svc.Update(id, req)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, milestone)
}

func (h *MilestoneHandler) Close(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	milestone, err := h.svc.Close(id)
	if err != nil {
		Error(w, http.StatusBadRequest, err.Error())
		return
	}
	OK(w, milestone)
}

func (h *MilestoneHandler) UpdateGate(w http.ResponseWriter, r *http.Request) {
	gateID := mux.Vars(r)["gateId"]
	var req models.UpdateGateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	gate, err := h.svc.UpdateGate(gateID, req)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, gate)
}

func (h *MilestoneHandler) AddGate(w http.ResponseWriter, r *http.Request) {
	milestoneID := mux.Vars(r)["milestoneId"]
	var req models.AddGateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	if req.Condition == "" {
		Error(w, http.StatusBadRequest, "condition is required")
		return
	}
	gate, err := h.svc.AddGate(milestoneID, req.Condition)
	if err != nil {
		Error(w, http.StatusBadRequest, err.Error())
		return
	}
	Created(w, gate)
}

func (h *MilestoneHandler) DeleteGate(w http.ResponseWriter, r *http.Request) {
	gateID := mux.Vars(r)["gateId"]
	err := h.svc.DeleteGate(gateID)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, map[string]string{"status": "deleted"})
}
