package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gorilla/mux"
	"github.com/hassan-akbar/projectflow/internal/middleware"
	"github.com/hassan-akbar/projectflow/internal/models"
	"github.com/hassan-akbar/projectflow/internal/services"
)

type InvoiceHandler struct {
	svc *services.InvoiceService
}

func NewInvoiceHandler(svc *services.InvoiceService) *InvoiceHandler {
	return &InvoiceHandler{svc: svc}
}

func (h *InvoiceHandler) GetAll(w http.ResponseWriter, r *http.Request) {
	wsID := middleware.GetWorkspaceID(r)
	invoices, err := h.svc.GetAll(wsID)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, invoices)
}

func (h *InvoiceHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := mux.Vars(r)["id"]
	var req models.UpdateInvoiceRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "invalid request")
		return
	}
	invoice, err := h.svc.Update(id, req)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	OK(w, invoice)
}
