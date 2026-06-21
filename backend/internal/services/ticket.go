package services

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/hassan-akbar/projectflow/internal/models"
)

type TicketService struct {
	db *sql.DB
}

func NewTicketService(db *sql.DB) *TicketService {
	return &TicketService{db: db}
}

func (s *TicketService) GetAll(workspaceID string, filters map[string]string) ([]models.Ticket, error) {
	query := `
		SELECT t.id, t.project_id, p.name, COALESCE(t.milestone_id::text,''), COALESCE(m.name,''),
		       t.title, t.description, t.status, t.priority,
		       COALESCE(t.assigned_to,''), t.created_by, COALESCE(t.due_date::text,''),
		       t.created_at, t.updated_at
		FROM tickets t
		JOIN projects p ON p.id = t.project_id
		LEFT JOIN milestones m ON m.id = t.milestone_id
		WHERE p.workspace_id = $1
	`
	args := []interface{}{workspaceID}
	i := 2

	if status, ok := filters["status"]; ok && status != "" && status != "all" {
		query += fmt.Sprintf(" AND t.status = $%d", i)
		args = append(args, status)
		i++
	}
	if priority, ok := filters["priority"]; ok && priority != "" && priority != "all" {
		query += fmt.Sprintf(" AND t.priority = $%d", i)
		args = append(args, priority)
		i++
	}
	if projectID, ok := filters["project_id"]; ok && projectID != "" {
		query += fmt.Sprintf(" AND t.project_id = $%d", i)
		args = append(args, projectID)
		i++
	}
	_ = i
	query += " ORDER BY t.created_at DESC"

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tickets []models.Ticket
	for rows.Next() {
		var t models.Ticket
		rows.Scan(&t.ID, &t.ProjectID, &t.ProjectName, &t.MilestoneID, &t.MilestoneName,
			&t.Title, &t.Description, &t.Status, &t.Priority,
			&t.AssignedTo, &t.CreatedBy, &t.DueDate,
			&t.CreatedAt, &t.UpdatedAt)
		t.Comments = s.getComments(t.ID)
		tickets = append(tickets, t)
	}
	if tickets == nil {
		tickets = []models.Ticket{}
	}
	return tickets, nil
}

func (s *TicketService) Create(workspaceID string, req models.CreateTicketRequest, createdBy string) (*models.Ticket, error) {
	// Generate ticket ID like TK-001
	var count int
	s.db.QueryRow(`SELECT COUNT(*) FROM tickets t JOIN projects p ON p.id=t.project_id WHERE p.workspace_id=$1`, workspaceID).Scan(&count)
	ticketID := fmt.Sprintf("TK-%03d", count+1)

	var milestoneID interface{}
	if req.MilestoneID != "" {
		milestoneID = req.MilestoneID
	}
	var dueDate interface{}
	if req.DueDate != "" {
		dueDate = req.DueDate
	}

	_, err := s.db.Exec(`
		INSERT INTO tickets (id, project_id, milestone_id, title, description, status, priority, assigned_to, created_by, due_date)
		VALUES ($1, $2, $3, $4, $5, 'open', $6, $7, $8, $9)
	`, ticketID, req.ProjectID, milestoneID, req.Title, req.Description, req.Priority, req.AssignedTo, createdBy, dueDate)
	if err != nil {
		return nil, fmt.Errorf("failed to create ticket: %w", err)
	}
	return s.getByID(ticketID)
}

func (s *TicketService) Update(id string, req models.UpdateTicketRequest) (*models.Ticket, error) {
	query := "UPDATE tickets SET updated_at=$1"
	args := []interface{}{time.Now()}
	i := 2
	if req.Status != "" {
		query += fmt.Sprintf(", status=$%d", i); args = append(args, req.Status); i++
	}
	if req.Priority != "" {
		query += fmt.Sprintf(", priority=$%d", i); args = append(args, req.Priority); i++
	}
	if req.AssignedTo != "" {
		query += fmt.Sprintf(", assigned_to=$%d", i); args = append(args, req.AssignedTo); i++
	}
	query += fmt.Sprintf(" WHERE id=$%d", i)
	args = append(args, id)
	if _, err := s.db.Exec(query, args...); err != nil {
		return nil, err
	}
	return s.getByID(id)
}

func (s *TicketService) AddComment(ticketID string, req models.CreateCommentRequest, userID, userName, initials string) (*models.Comment, error) {
	id := uuid.New().String()
	_, err := s.db.Exec(`
		INSERT INTO ticket_comments (id, ticket_id, user_id, user_name, initials, comment_text)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, id, ticketID, userID, userName, initials, req.Text)
	if err != nil {
		return nil, err
	}
	var c models.Comment
	s.db.QueryRow("SELECT id, ticket_id, user_id, user_name, initials, comment_text, created_at FROM ticket_comments WHERE id=$1", id).
		Scan(&c.ID, &c.TicketID, &c.UserID, &c.UserName, &c.Initials, &c.Text, &c.CreatedAt)
	return &c, nil
}

func (s *TicketService) getByID(id string) (*models.Ticket, error) {
	var t models.Ticket
	err := s.db.QueryRow(`
		SELECT t.id, t.project_id, p.name, COALESCE(t.milestone_id::text,''), COALESCE(m.name,''),
		       t.title, t.description, t.status, t.priority,
		       COALESCE(t.assigned_to,''), t.created_by, COALESCE(t.due_date::text,''),
		       t.created_at, t.updated_at
		FROM tickets t
		JOIN projects p ON p.id = t.project_id
		LEFT JOIN milestones m ON m.id = t.milestone_id
		WHERE t.id=$1
	`, id).Scan(&t.ID, &t.ProjectID, &t.ProjectName, &t.MilestoneID, &t.MilestoneName,
		&t.Title, &t.Description, &t.Status, &t.Priority,
		&t.AssignedTo, &t.CreatedBy, &t.DueDate,
		&t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, err
	}
	t.Comments = s.getComments(t.ID)
	return &t, nil
}

func (s *TicketService) getComments(ticketID string) []models.Comment {
	rows, _ := s.db.Query("SELECT id, ticket_id, user_id, user_name, initials, comment_text, created_at FROM ticket_comments WHERE ticket_id=$1 ORDER BY created_at ASC", ticketID)
	if rows == nil {
		return []models.Comment{}
	}
	defer rows.Close()
	var comments []models.Comment
	for rows.Next() {
		var c models.Comment
		rows.Scan(&c.ID, &c.TicketID, &c.UserID, &c.UserName, &c.Initials, &c.Text, &c.CreatedAt)
		comments = append(comments, c)
	}
	if comments == nil {
		return []models.Comment{}
	}
	return comments
}
