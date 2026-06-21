package services

import (
	"database/sql"
	"github.com/google/uuid"
	"github.com/hassan-akbar/projectflow/internal/models"
)

type CostService struct {
	db *sql.DB
}

func NewCostService(db *sql.DB) *CostService {
	return &CostService{db: db}
}

func (s *CostService) Create(projectID string, req models.CreateCostRequest) (*models.ExternalCost, error) {
	id := uuid.New().String()
	_, err := s.db.Exec(`INSERT INTO external_costs (id, project_id, vendor_name, amount, category) VALUES ($1,$2,$3,$4,$5)`,
		id, projectID, req.Vendor, req.Amount, req.Category)
	if err != nil {
		return nil, err
	}
	var c models.ExternalCost
	s.db.QueryRow("SELECT id, project_id, vendor_name, amount, category, created_at FROM external_costs WHERE id=$1", id).
		Scan(&c.ID, &c.ProjectID, &c.Vendor, &c.Amount, &c.Category, &c.CreatedAt)
	return &c, nil
}

func (s *CostService) Delete(id, projectID string) error {
	_, err := s.db.Exec("DELETE FROM external_costs WHERE id=$1 AND project_id=$2", id, projectID)
	return err
}
