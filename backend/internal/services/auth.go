package services

import (
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"github.com/hassan-akbar/projectflow/internal/models"
)

type AuthService struct {
	db        *sql.DB
	jwtSecret string
	jwtExpiry time.Duration
}

func NewAuthService(db *sql.DB, secret string, expiry time.Duration) *AuthService {
	return &AuthService{db: db, jwtSecret: secret, jwtExpiry: expiry}
}

func (s *AuthService) Register(req models.RegisterRequest) (*models.AuthResponse, error) {
	if req.Email == "" || req.Password == "" || req.FullName == "" {
		return nil, errors.New("email, password, and full name are required")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	wsID := uuid.New().String()
	userID := uuid.New().String()

	tx, err := s.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	_, err = tx.Exec(
		"INSERT INTO workspaces (id, name, owner_id) VALUES ($1, $2, $3)",
		wsID, req.CompanyName, userID,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create workspace: %w", err)
	}

	initials := makeInitials(req.FullName)
	_, err = tx.Exec(
		"INSERT INTO users (id, email, password_hash, full_name, workspace_id, role, initials) VALUES ($1, $2, $3, $4, $5, $6, $7)",
		userID, req.Email, string(hash), req.FullName, wsID, "owner", initials,
	)
	if err != nil {
		if strings.Contains(err.Error(), "unique") {
			return nil, errors.New("email already registered")
		}
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	user := &models.User{
		ID: userID, Email: req.Email, FullName: req.FullName,
		WorkspaceID: wsID, Role: "owner", Initials: initials,
	}

	token, err := s.generateToken(user)
	if err != nil {
		return nil, err
	}

	return &models.AuthResponse{User: user, Token: token, WorkspaceID: wsID}, nil
}

func (s *AuthService) Login(req models.LoginRequest) (*models.AuthResponse, error) {
	var user models.User
	err := s.db.QueryRow(
		"SELECT id, email, password_hash, full_name, workspace_id, role, initials FROM users WHERE email=$1",
		req.Email,
	).Scan(&user.ID, &user.Email, &user.PasswordHash, &user.FullName, &user.WorkspaceID, &user.Role, &user.Initials)
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return nil, errors.New("invalid email or password")
	}

	token, err := s.generateToken(&user)
	if err != nil {
		return nil, err
	}

	return &models.AuthResponse{User: &user, Token: token, WorkspaceID: user.WorkspaceID}, nil
}

func (s *AuthService) ValidateToken(tokenStr string) (map[string]string, error) {
	token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
		}
		return []byte(s.jwtSecret), nil
	})
	if err != nil || !token.Valid {
		return nil, errors.New("invalid or expired token")
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, errors.New("invalid token claims")
	}

	return map[string]string{
		"user_id":      fmt.Sprint(claims["user_id"]),
		"workspace_id": fmt.Sprint(claims["workspace_id"]),
		"role":         fmt.Sprint(claims["role"]),
	}, nil
}

func (s *AuthService) generateToken(user *models.User) (string, error) {
	claims := jwt.MapClaims{
		"user_id":      user.ID,
		"workspace_id": user.WorkspaceID,
		"role":         user.Role,
		"exp":          time.Now().Add(s.jwtExpiry).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(s.jwtSecret))
}

func makeInitials(name string) string {
	parts := strings.Fields(name)
	result := ""
	for _, p := range parts {
		if len(p) > 0 {
			result += strings.ToUpper(string(p[0]))
		}
	}
	if len(result) > 2 {
		return result[:2]
	}
	return result
}
