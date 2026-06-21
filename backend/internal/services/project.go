package services

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/hassan-akbar/projectflow/internal/models"
)

type ProjectService struct {
	db *sql.DB
}

func NewProjectService(db *sql.DB) *ProjectService {
	return &ProjectService{db: db}
}

func (s *ProjectService) GetAll(workspaceID string) ([]models.Project, error) {
	rows, err := s.db.Query(`
		SELECT p.id, p.workspace_id, p.client_id, c.company_name, p.name, p.description,
		       p.budget, COALESCE(p.due_date::text,''), p.status, p.progress,
		       p.created_at, p.updated_at
		FROM projects p
		LEFT JOIN clients c ON c.id = p.client_id
		WHERE p.workspace_id = $1
		ORDER BY p.created_at DESC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var projects []models.Project
	for rows.Next() {
		var p models.Project
		if err := rows.Scan(&p.ID, &p.WorkspaceID, &p.ClientID, &p.ClientName, &p.Name,
			&p.Description, &p.Budget, &p.DueDate, &p.Status, &p.Progress,
			&p.CreatedAt, &p.UpdatedAt); err != nil {
			return nil, err
		}
		p.Received, p.ExternalCosts = s.getFinancials(p.ID)
		p.Outstanding = p.Budget - p.Received
		p.NetProfit = p.Received - p.ExternalCosts
		projects = append(projects, p)
	}
	if projects == nil {
		projects = []models.Project{}
	}
	return projects, nil
}

func (s *ProjectService) GetByID(id, workspaceID string) (*models.Project, error) {
	var p models.Project
	err := s.db.QueryRow(`
		SELECT p.id, p.workspace_id, p.client_id, c.company_name, p.name, p.description,
		       p.budget, COALESCE(p.due_date::text,''), p.status, p.progress,
		       p.created_at, p.updated_at
		FROM projects p
		LEFT JOIN clients c ON c.id = p.client_id
		WHERE p.id = $1 AND p.workspace_id = $2
	`, id, workspaceID).Scan(
		&p.ID, &p.WorkspaceID, &p.ClientID, &p.ClientName, &p.Name,
		&p.Description, &p.Budget, &p.DueDate, &p.Status, &p.Progress,
		&p.CreatedAt, &p.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("project not found")
	}

	p.Received, p.ExternalCosts = s.getFinancials(p.ID)
	p.Outstanding = p.Budget - p.Received
	p.NetProfit = p.Received - p.ExternalCosts

	// Load milestones
	ms, err := s.getMilestones(p.ID)
	if err == nil {
		p.Milestones = ms
	}

	// Load external costs list
	costs, err := s.getCosts(p.ID)
	if err == nil {
		p.ExternalCostsList = costs
	}

	return &p, nil
}

func (s *ProjectService) Create(workspaceID string, req models.CreateProjectRequest) (*models.Project, error) {
	id := uuid.New().String()
	var dueDate interface{}
	if req.DueDate != "" {
		dueDate = req.DueDate
	}
	_, err := s.db.Exec(`
		INSERT INTO projects (id, workspace_id, client_id, name, description, budget, due_date, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
	`, id, workspaceID, req.ClientID, req.Name, req.Description, req.Budget, dueDate)
	if err != nil {
		return nil, fmt.Errorf("failed to create project: %w", err)
	}
	return s.GetByID(id, workspaceID)
}

func (s *ProjectService) Update(id, workspaceID string, req models.UpdateProjectRequest) (*models.Project, error) {
	_, err := s.db.Exec(`
		UPDATE projects SET name=$1, budget=$2, due_date=$3, status=$4, description=$5, updated_at=$6
		WHERE id=$7 AND workspace_id=$8
	`, req.Name, req.Budget, req.DueDate, req.Status, req.Description, time.Now(), id, workspaceID)
	if err != nil {
		return nil, err
	}
	return s.GetByID(id, workspaceID)
}

func (s *ProjectService) Delete(id, workspaceID string) error {
	_, err := s.db.Exec("DELETE FROM projects WHERE id=$1 AND workspace_id=$2", id, workspaceID)
	return err
}

func (s *ProjectService) getFinancials(projectID string) (received, extCosts float64) {
	s.db.QueryRow(`
		SELECT COALESCE(SUM(i.amount),0)
		FROM invoices i
		JOIN milestones m ON m.id = i.milestone_id
		WHERE m.project_id=$1 AND i.status='paid'
	`, projectID).Scan(&received)

	s.db.QueryRow(`SELECT COALESCE(SUM(amount),0) FROM external_costs WHERE project_id=$1`,
		projectID).Scan(&extCosts)
	return
}

func (s *ProjectService) getMilestones(projectID string) ([]models.Milestone, error) {
	rows, err := s.db.Query(`
		SELECT id, project_id, name, sequence_order, invoice_amount, status, invoice_status,
		       start_date, end_date, created_at, updated_at
		FROM milestones WHERE project_id=$1 ORDER BY sequence_order ASC
	`, projectID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var milestones []models.Milestone
	for rows.Next() {
		var m models.Milestone
		var startDate, endDate sql.NullTime
		if err := rows.Scan(&m.ID, &m.ProjectID, &m.Name, &m.Order, &m.InvoiceAmount,
			&m.Status, &m.InvoiceStatus, &startDate, &endDate, &m.CreatedAt, &m.UpdatedAt); err != nil {
			return nil, err
		}
		if startDate.Valid {
			m.StartDate = &startDate.Time
		}
		if endDate.Valid {
			m.EndDate = &endDate.Time
		}
		gates, _ := s.getGates(m.ID)
		m.Gates = gates
		milestones = append(milestones, m)
	}
	if milestones == nil {
		milestones = []models.Milestone{}
	}
	return milestones, nil
}

func (s *ProjectService) getGates(milestoneID string) ([]models.Gate, error) {
	rows, err := s.db.Query(`
		SELECT id, milestone_id, condition_text, is_met, sequence_order, created_at, updated_at
		FROM gates WHERE milestone_id=$1 ORDER BY sequence_order ASC
	`, milestoneID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var gates []models.Gate
	for rows.Next() {
		var g models.Gate
		rows.Scan(&g.ID, &g.MilestoneID, &g.Condition, &g.IsMet, &g.Order, &g.CreatedAt, &g.UpdatedAt)
		gates = append(gates, g)
	}
	if gates == nil {
		gates = []models.Gate{}
	}
	return gates, nil
}

func (s *ProjectService) getCosts(projectID string) ([]models.ExternalCost, error) {
	rows, err := s.db.Query(`SELECT id, project_id, vendor_name, amount, category, created_at FROM external_costs WHERE project_id=$1`, projectID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var costs []models.ExternalCost
	for rows.Next() {
		var c models.ExternalCost
		rows.Scan(&c.ID, &c.ProjectID, &c.Vendor, &c.Amount, &c.Category, &c.CreatedAt)
		costs = append(costs, c)
	}
	if costs == nil {
		costs = []models.ExternalCost{}
	}
	return costs, nil
}
