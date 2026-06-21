package services

import (
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/hassan-akbar/projectflow/internal/models"
)

type MilestoneService struct {
	db *sql.DB
}

func NewMilestoneService(db *sql.DB) *MilestoneService {
	return &MilestoneService{db: db}
}

func (s *MilestoneService) GetByProject(projectID string) ([]models.Milestone, error) {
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
		rows.Scan(&m.ID, &m.ProjectID, &m.Name, &m.Order, &m.InvoiceAmount,
			&m.Status, &m.InvoiceStatus, &startDate, &endDate, &m.CreatedAt, &m.UpdatedAt)
		if startDate.Valid {
			m.StartDate = &startDate.Time
		}
		if endDate.Valid {
			m.EndDate = &endDate.Time
		}
		m.Gates = s.getGatesForMilestone(m.ID)
		milestones = append(milestones, m)
	}
	if milestones == nil {
		milestones = []models.Milestone{}
	}
	return milestones, nil
}

func (s *MilestoneService) Create(projectID string, req models.CreateMilestoneRequest) (*models.Milestone, error) {
	var count int
	s.db.QueryRow("SELECT COUNT(*) FROM milestones WHERE project_id=$1", projectID).Scan(&count)

	status := "locked"
	if count == 0 {
		status = "active"
	}

	var startDate, endDate interface{}
	if req.StartDate != "" {
		if t, err := parseDateTime(req.StartDate); err == nil {
			startDate = t
		}
	}
	if req.EndDate != "" {
		if t, err := parseDateTime(req.EndDate); err == nil {
			endDate = t
		}
	}

	id := uuid.New().String()
	_, err := s.db.Exec(`
		INSERT INTO milestones (id, project_id, name, sequence_order, invoice_amount, status, invoice_status, start_date, end_date)
		VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8)
	`, id, projectID, req.Name, count+1, req.InvoiceAmount, status, startDate, endDate)
	if err != nil {
		return nil, fmt.Errorf("failed to create milestone: %w", err)
	}

	for i, gateText := range req.Gates {
		gateID := uuid.New().String()
		s.db.Exec(`INSERT INTO gates (id, milestone_id, condition_text, sequence_order) VALUES ($1, $2, $3, $4)`,
			gateID, id, gateText, i+1)
	}

	invID := uuid.New().String()
	invNum := fmt.Sprintf("INV-%03d", count+1)
	s.db.Exec(`INSERT INTO invoices (id, milestone_id, invoice_number, amount, status) VALUES ($1, $2, $3, $4, 'pending')`,
		invID, id, invNum, req.InvoiceAmount)

	return s.getByID(id)
}

func (s *MilestoneService) Update(id string, req models.UpdateMilestoneRequest) (*models.Milestone, error) {
	var startDate, endDate interface{}
	if req.StartDate != "" {
		if t, err := parseDateTime(req.StartDate); err == nil {
			startDate = t
		}
	}
	if req.EndDate != "" {
		if t, err := parseDateTime(req.EndDate); err == nil {
			endDate = t
		}
	}

	// Build dynamic update: always update name and timestamps; optionally update dates
	if req.StartDate == "" && req.EndDate == "" {
		_, err := s.db.Exec(`UPDATE milestones SET name=$1, updated_at=$2 WHERE id=$3`,
			req.Name, time.Now(), id)
		if err != nil {
			return nil, err
		}
	} else if req.StartDate != "" && req.EndDate != "" {
		_, err := s.db.Exec(`UPDATE milestones SET name=$1, start_date=$2, end_date=$3, updated_at=$4 WHERE id=$5`,
			req.Name, startDate, endDate, time.Now(), id)
		if err != nil {
			return nil, err
		}
	} else if req.StartDate != "" {
		_, err := s.db.Exec(`UPDATE milestones SET name=$1, start_date=$2, updated_at=$3 WHERE id=$4`,
			req.Name, startDate, time.Now(), id)
		if err != nil {
			return nil, err
		}
	} else {
		_, err := s.db.Exec(`UPDATE milestones SET name=$1, end_date=$2, updated_at=$3 WHERE id=$4`,
			req.Name, endDate, time.Now(), id)
		if err != nil {
			return nil, err
		}
	}

	return s.getByID(id)
}

func (s *MilestoneService) Close(id string) (*models.Milestone, error) {
	var total, met int
	s.db.QueryRow("SELECT COUNT(*) FROM gates WHERE milestone_id=$1", id).Scan(&total)
	s.db.QueryRow("SELECT COUNT(*) FROM gates WHERE milestone_id=$1 AND is_met=true", id).Scan(&met)

	if total > 0 && met < total {
		return nil, errors.New("not all gate conditions are met")
	}

	tx, _ := s.db.Begin()
	defer tx.Rollback()

	var m models.Milestone
	tx.QueryRow("SELECT id, project_id, sequence_order FROM milestones WHERE id=$1", id).
		Scan(&m.ID, &m.ProjectID, &m.Order)

	tx.Exec(`UPDATE milestones SET status='completed', invoice_status='paid', updated_at=$1 WHERE id=$2`,
		time.Now(), id)

	tx.Exec(`UPDATE invoices SET status='paid', paid_date=$1, updated_at=$2 WHERE milestone_id=$3`,
		time.Now().Format("2006-01-02"), time.Now(), id)

	tx.Exec(`UPDATE milestones SET status='active', updated_at=$1
		WHERE project_id=$2 AND sequence_order=$3 AND status='locked'`,
		time.Now(), m.ProjectID, m.Order+1)

	var totalMs, completedMs int
	tx.QueryRow("SELECT COUNT(*) FROM milestones WHERE project_id=$1", m.ProjectID).Scan(&totalMs)
	tx.QueryRow("SELECT COUNT(*) FROM milestones WHERE project_id=$1 AND status='completed'", m.ProjectID).Scan(&completedMs)
	progress := 0
	if totalMs > 0 {
		progress = (completedMs * 100) / totalMs
	}
	status := "active"
	if progress == 100 {
		status = "completed"
	}
	tx.Exec("UPDATE projects SET progress=$1, status=$2, updated_at=$3 WHERE id=$4",
		progress, status, time.Now(), m.ProjectID)

	tx.Commit()
	return s.getByID(id)
}

func (s *MilestoneService) UpdateGate(gateID string, req models.UpdateGateRequest) (*models.Gate, error) {
	_, err := s.db.Exec("UPDATE gates SET is_met=$1, updated_at=$2 WHERE id=$3", req.IsMet, time.Now(), gateID)
	if err != nil {
		return nil, err
	}
	var g models.Gate
	s.db.QueryRow("SELECT id, milestone_id, condition_text, is_met, sequence_order, created_at, updated_at FROM gates WHERE id=$1", gateID).
		Scan(&g.ID, &g.MilestoneID, &g.Condition, &g.IsMet, &g.Order, &g.CreatedAt, &g.UpdatedAt)
	return &g, nil
}

func (s *MilestoneService) AddGate(milestoneID string, condition string) (*models.Gate, error) {
	var maxOrder int
	s.db.QueryRow("SELECT COALESCE(MAX(sequence_order), 0) FROM gates WHERE milestone_id=$1", milestoneID).Scan(&maxOrder)

	id := uuid.New().String()
	_, err := s.db.Exec(`INSERT INTO gates (id, milestone_id, condition_text, sequence_order, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6)`,
		id, milestoneID, condition, maxOrder+1, time.Now(), time.Now())
	if err != nil {
		return nil, err
	}

	var g models.Gate
	s.db.QueryRow("SELECT id, milestone_id, condition_text, is_met, sequence_order, created_at, updated_at FROM gates WHERE id=$1", id).
		Scan(&g.ID, &g.MilestoneID, &g.Condition, &g.IsMet, &g.Order, &g.CreatedAt, &g.UpdatedAt)
	return &g, nil
}

func (s *MilestoneService) DeleteGate(gateID string) error {
	_, err := s.db.Exec("DELETE FROM gates WHERE id=$1", gateID)
	return err
}

func (s *MilestoneService) getByID(id string) (*models.Milestone, error) {
	var m models.Milestone
	var startDate, endDate sql.NullTime
	err := s.db.QueryRow(`
		SELECT id, project_id, name, sequence_order, invoice_amount, status, invoice_status,
		       start_date, end_date, created_at, updated_at
		FROM milestones WHERE id=$1`, id).
		Scan(&m.ID, &m.ProjectID, &m.Name, &m.Order, &m.InvoiceAmount, &m.Status, &m.InvoiceStatus,
			&startDate, &endDate, &m.CreatedAt, &m.UpdatedAt)
	if err != nil {
		return nil, err
	}
	if startDate.Valid {
		m.StartDate = &startDate.Time
	}
	if endDate.Valid {
		m.EndDate = &endDate.Time
	}
	m.Gates = s.getGatesForMilestone(m.ID)
	return &m, nil
}

func (s *MilestoneService) getGatesForMilestone(milestoneID string) []models.Gate {
	rows, _ := s.db.Query("SELECT id, milestone_id, condition_text, is_met, sequence_order, created_at, updated_at FROM gates WHERE milestone_id=$1 ORDER BY sequence_order", milestoneID)
	if rows == nil {
		return []models.Gate{}
	}
	defer rows.Close()
	var gates []models.Gate
	for rows.Next() {
		var g models.Gate
		rows.Scan(&g.ID, &g.MilestoneID, &g.Condition, &g.IsMet, &g.Order, &g.CreatedAt, &g.UpdatedAt)
		gates = append(gates, g)
	}
	if gates == nil {
		return []models.Gate{}
	}
	return gates
}

// parseDateTime accepts "2006-01-02T15:04" (datetime-local) or "2006-01-02T15:04:05Z07:00" (RFC3339)
func parseDateTime(s string) (time.Time, error) {
	layouts := []string{
		"2006-01-02T15:04",
		time.RFC3339,
		"2006-01-02T15:04:05",
		"2006-01-02",
	}
	for _, layout := range layouts {
		if t, err := time.Parse(layout, s); err == nil {
			return t, nil
		}
	}
	return time.Time{}, fmt.Errorf("cannot parse date: %s", s)
}
