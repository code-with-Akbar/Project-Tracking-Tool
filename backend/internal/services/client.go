package services

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/hassan-akbar/projectflow/internal/models"
)

type ClientService struct {
	db *sql.DB
}

func NewClientService(db *sql.DB) *ClientService {
	return &ClientService{db: db}
}

func (s *ClientService) GetAll(workspaceID string) ([]models.Client, error) {
	rows, err := s.db.Query(`
		SELECT c.id, c.workspace_id, c.company_name, c.contact_name,
		       c.email, c.phone, c.address, c.tax_id, c.notes,
		       c.created_at, c.updated_at
		FROM clients c WHERE c.workspace_id=$1 ORDER BY c.company_name ASC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var clients []models.Client
	for rows.Next() {
		var c models.Client
		rows.Scan(&c.ID, &c.WorkspaceID, &c.CompanyName, &c.ContactName,
			&c.Email, &c.Phone, &c.Address, &c.TaxID, &c.Notes,
			&c.CreatedAt, &c.UpdatedAt)

		// Get project count and total value
		s.db.QueryRow("SELECT COUNT(*), COALESCE(SUM(budget),0) FROM projects WHERE client_id=$1", c.ID).
			Scan(&c.ProjectCount, &c.TotalValue)
		clients = append(clients, c)
	}
	if clients == nil {
		clients = []models.Client{}
	}
	return clients, nil
}

func (s *ClientService) Create(workspaceID string, req models.CreateClientRequest) (*models.Client, error) {
	id := uuid.New().String()
	_, err := s.db.Exec(`
		INSERT INTO clients (id, workspace_id, company_name, contact_name, email, phone, address, tax_id, notes)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
	`, id, workspaceID, req.CompanyName, req.ContactName, req.Email, req.Phone, req.Address, req.TaxID, req.Notes)
	if err != nil {
		return nil, fmt.Errorf("failed to create client: %w", err)
	}
	return s.getByID(id)
}

func (s *ClientService) Update(id, workspaceID string, req models.UpdateClientRequest) (*models.Client, error) {
	_, err := s.db.Exec(`
		UPDATE clients SET company_name=$1, contact_name=$2, email=$3, phone=$4,
		                   address=$5, tax_id=$6, notes=$7, updated_at=$8
		WHERE id=$9 AND workspace_id=$10
	`, req.CompanyName, req.ContactName, req.Email, req.Phone,
		req.Address, req.TaxID, req.Notes, time.Now(), id, workspaceID)
	if err != nil {
		return nil, err
	}
	return s.getByID(id)
}

func (s *ClientService) Delete(id, workspaceID string) error {
	_, err := s.db.Exec("DELETE FROM clients WHERE id=$1 AND workspace_id=$2", id, workspaceID)
	return err
}

func (s *ClientService) getByID(id string) (*models.Client, error) {
	var c models.Client
	err := s.db.QueryRow(`SELECT id, workspace_id, company_name, contact_name, email, phone, address, tax_id, notes, created_at, updated_at FROM clients WHERE id=$1`, id).
		Scan(&c.ID, &c.WorkspaceID, &c.CompanyName, &c.ContactName, &c.Email, &c.Phone, &c.Address, &c.TaxID, &c.Notes, &c.CreatedAt, &c.UpdatedAt)
	return &c, err
}
