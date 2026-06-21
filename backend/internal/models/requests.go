package models

// Auth requests
type RegisterRequest struct {
	Email       string `json:"email"`
	Password    string `json:"password"`
	FullName    string `json:"full_name"`
	CompanyName string `json:"company_name"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// Client requests
type CreateClientRequest struct {
	CompanyName string `json:"company_name"`
	ContactName string `json:"contact_name"`
	Email       string `json:"email"`
	Phone       string `json:"phone"`
	Address     string `json:"address"`
	TaxID       string `json:"tax_id"`
	Notes       string `json:"notes"`
}

type UpdateClientRequest = CreateClientRequest

// Project requests
type CreateProjectRequest struct {
	Name        string  `json:"name"`
	ClientID    string  `json:"client_id"`
	Budget      float64 `json:"budget"`
	DueDate     string  `json:"due_date"`
	Description string  `json:"description"`
}

type UpdateProjectRequest struct {
	Name        string  `json:"name"`
	Budget      float64 `json:"budget"`
	DueDate     string  `json:"due_date"`
	Status      string  `json:"status"`
	Description string  `json:"description"`
}

// Milestone requests
type CreateMilestoneRequest struct {
	Name          string   `json:"name"`
	InvoiceAmount float64  `json:"invoice_amount"`
	Gates         []string `json:"gates"`
	StartDate     string   `json:"start_date"`
	EndDate       string   `json:"end_date"`
}

type UpdateMilestoneRequest struct {
	Name      string `json:"name"`
	Status    string `json:"status"`
	StartDate string `json:"start_date"`
	EndDate   string `json:"end_date"`
}

type UpdateGateRequest struct {
	IsMet bool `json:"is_met"`
}

type AddGateRequest struct {
	Condition string `json:"condition"`
}

// Invoice requests
type UpdateInvoiceRequest struct {
	Status        string `json:"status"`
	PaidDate      string `json:"paid_date"`
	PaymentMethod string `json:"payment_method"`
}

// Ticket requests
type CreateTicketRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	ProjectID   string `json:"project_id"`
	MilestoneID string `json:"milestone_id"`
	Priority    string `json:"priority"`
	AssignedTo  string `json:"assigned_to"`
	DueDate     string `json:"due_date"`
}

type UpdateTicketRequest struct {
	Status     string `json:"status"`
	Priority   string `json:"priority"`
	AssignedTo string `json:"assigned_to"`
}

type CreateCommentRequest struct {
	Text string `json:"text"`
}

// External cost requests
type CreateCostRequest struct {
	Vendor   string  `json:"vendor"`
	Amount   float64 `json:"amount"`
	Category string  `json:"category"`
}

// Generic response
type Response struct {
	Data    interface{} `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
	Message string      `json:"message,omitempty"`
}
