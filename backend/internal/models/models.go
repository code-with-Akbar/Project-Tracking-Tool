package models

import "time"

// ── Auth ─────────────────────────────────────────────────────────────────────

type User struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	FullName     string    `json:"full_name"`
	WorkspaceID  string    `json:"workspace_id"`
	Role         string    `json:"role"`
	Initials     string    `json:"initials"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Workspace struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	OwnerID   string    `json:"owner_id"`
	Currency  string    `json:"currency"`
	CreatedAt time.Time `json:"created_at"`
}

type AuthResponse struct {
	User        *User  `json:"user"`
	Token       string `json:"token"`
	WorkspaceID string `json:"workspace_id"`
}

// ── Client ────────────────────────────────────────────────────────────────────

type Client struct {
	ID           string    `json:"id"`
	WorkspaceID  string    `json:"workspace_id"`
	CompanyName  string    `json:"company_name"`
	ContactName  string    `json:"contact_name"`
	Email        string    `json:"email"`
	Phone        string    `json:"phone"`
	Address      string    `json:"address"`
	TaxID        string    `json:"tax_id"`
	Notes        string    `json:"notes"`
	ProjectCount int       `json:"project_count"`
	TotalValue   float64   `json:"total_value"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// ── Project ───────────────────────────────────────────────────────────────────

type Project struct {
	ID            string     `json:"id"`
	WorkspaceID   string     `json:"workspace_id"`
	ClientID      string     `json:"client_id"`
	ClientName    string     `json:"client_name"`
	Name          string     `json:"name"`
	Description   string     `json:"description"`
	Budget        float64    `json:"budget"`
	DueDate       string     `json:"due_date"`
	Status        string     `json:"status"`
	Progress      int        `json:"progress"`
	Received      float64    `json:"received"`
	Outstanding   float64    `json:"outstanding"`
	ExternalCosts float64    `json:"external_costs"`
	NetProfit     float64    `json:"net_profit"`
	Milestones    []Milestone `json:"milestones,omitempty"`
	ExternalCostsList []ExternalCost `json:"external_costs_list,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`
}

// ── Milestone ─────────────────────────────────────────────────────────────────

type Gate struct {
	ID          string    `json:"id"`
	MilestoneID string    `json:"milestone_id"`
	Condition   string    `json:"condition"`
	IsMet       bool      `json:"is_met"`
	Order       int       `json:"order"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Milestone struct {
	ID            string     `json:"id"`
	ProjectID     string     `json:"project_id"`
	Name          string     `json:"name"`
	Order         int        `json:"order"`
	InvoiceAmount float64    `json:"invoice_amount"`
	Status        string     `json:"status"`
	InvoiceStatus string     `json:"invoice_status"`
	StartDate     *time.Time `json:"start_date"`
	EndDate       *time.Time `json:"end_date"`
	Gates         []Gate     `json:"gates,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`
}

// ── Invoice ───────────────────────────────────────────────────────────────────

type Invoice struct {
	ID            string    `json:"id"`
	MilestoneID   string    `json:"milestone_id"`
	InvoiceNumber string    `json:"invoice_number"`
	Amount        float64   `json:"amount"`
	Status        string    `json:"status"`
	DueDate       string    `json:"due_date"`
	PaidDate      string    `json:"paid_date"`
	PaymentMethod string    `json:"payment_method"`
	ProjectName   string    `json:"project_name"`
	ClientName    string    `json:"client_name"`
	MilestoneName string    `json:"milestone_name"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

// ── Ticket ────────────────────────────────────────────────────────────────────

type Comment struct {
	ID        string    `json:"id"`
	TicketID  string    `json:"ticket_id"`
	UserID    string    `json:"user_id"`
	UserName  string    `json:"user_name"`
	Initials  string    `json:"initials"`
	Text      string    `json:"text"`
	CreatedAt time.Time `json:"created_at"`
}

type Ticket struct {
	ID            string    `json:"id"`
	ProjectID     string    `json:"project_id"`
	ProjectName   string    `json:"project_name"`
	MilestoneID   string    `json:"milestone_id"`
	MilestoneName string    `json:"milestone_name"`
	Title         string    `json:"title"`
	Description   string    `json:"description"`
	Status        string    `json:"status"`
	Priority      string    `json:"priority"`
	AssignedTo    string    `json:"assigned_to"`
	CreatedBy     string    `json:"created_by"`
	DueDate       string    `json:"due_date"`
	Comments      []Comment `json:"comments,omitempty"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

// ── External Cost ─────────────────────────────────────────────────────────────

type ExternalCost struct {
	ID        string    `json:"id"`
	ProjectID string    `json:"project_id"`
	Vendor    string    `json:"vendor"`
	Amount    float64   `json:"amount"`
	Category  string    `json:"category"`
	CreatedAt time.Time `json:"created_at"`
}

// ── Activity ──────────────────────────────────────────────────────────────────

type ActivityLog struct {
	ID          string      `json:"id"`
	WorkspaceID string      `json:"workspace_id"`
	UserID      string      `json:"user_id"`
	Action      string      `json:"action"`
	EntityType  string      `json:"entity_type"`
	EntityID    string      `json:"entity_id"`
	CreatedAt   time.Time   `json:"created_at"`
}
