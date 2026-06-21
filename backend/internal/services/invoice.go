package services

import (
	"database/sql"
	"time"

	"github.com/hassan-akbar/projectflow/internal/models"
)

type InvoiceService struct {
	db *sql.DB
}

func NewInvoiceService(db *sql.DB) *InvoiceService {
	return &InvoiceService{db: db}
}

func (s *InvoiceService) GetAll(workspaceID string) ([]models.Invoice, error) {
	rows, err := s.db.Query(`
		SELECT i.id, i.milestone_id, i.invoice_number, i.amount, i.status,
		       COALESCE(i.due_date::text,''), COALESCE(i.paid_date::text,''), COALESCE(i.payment_method,''),
		       p.name, c.company_name, m.name,
		       i.created_at, i.updated_at
		FROM invoices i
		JOIN milestones m ON m.id = i.milestone_id
		JOIN projects p ON p.id = m.project_id
		JOIN clients c ON c.id = p.client_id
		WHERE p.workspace_id = $1
		ORDER BY i.created_at DESC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var invoices []models.Invoice
	for rows.Next() {
		var inv models.Invoice
		rows.Scan(&inv.ID, &inv.MilestoneID, &inv.InvoiceNumber, &inv.Amount, &inv.Status,
			&inv.DueDate, &inv.PaidDate, &inv.PaymentMethod,
			&inv.ProjectName, &inv.ClientName, &inv.MilestoneName,
			&inv.CreatedAt, &inv.UpdatedAt)
		invoices = append(invoices, inv)
	}
	if invoices == nil {
		invoices = []models.Invoice{}
	}
	return invoices, nil
}

func (s *InvoiceService) Update(id string, req models.UpdateInvoiceRequest) (*models.Invoice, error) {
	var paidDate interface{}
	if req.PaidDate != "" {
		paidDate = req.PaidDate
	}
	_, err := s.db.Exec(`
		UPDATE invoices SET status=$1, paid_date=$2, payment_method=$3, updated_at=$4 WHERE id=$5
	`, req.Status, paidDate, req.PaymentMethod, time.Now(), id)
	if err != nil {
		return nil, err
	}

	var inv models.Invoice
	s.db.QueryRow(`
		SELECT i.id, i.milestone_id, i.invoice_number, i.amount, i.status,
		       COALESCE(i.due_date::text,''), COALESCE(i.paid_date::text,''), COALESCE(i.payment_method,''),
		       p.name, c.company_name, m.name,
		       i.created_at, i.updated_at
		FROM invoices i
		JOIN milestones m ON m.id = i.milestone_id
		JOIN projects p ON p.id = m.project_id
		JOIN clients c ON c.id = p.client_id
		WHERE i.id = $1
	`, id).Scan(&inv.ID, &inv.MilestoneID, &inv.InvoiceNumber, &inv.Amount, &inv.Status,
		&inv.DueDate, &inv.PaidDate, &inv.PaymentMethod,
		&inv.ProjectName, &inv.ClientName, &inv.MilestoneName,
		&inv.CreatedAt, &inv.UpdatedAt)

	return &inv, nil
}
