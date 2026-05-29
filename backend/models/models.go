package models

import (
	"database/sql"
	"encoding/json"
	"time"
)

type Admin struct {
	ID           int       `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Name         string    `json:"name"`
	CreatedAt    time.Time `json:"created_at"`
}

type Buyer struct {
	ID        int       `json:"id"`
	Name      string    `json:"name"`
	Active    bool      `json:"active"`
	CreatedAt time.Time `json:"created_at"`
}

type Session struct {
	ID          int            `json:"id"`
	Title       string         `json:"title"`
	Date        string         `json:"date"`
	Status      string         `json:"status"`
	CloseReason sql.NullString `json:"-"`
	CloseReasonStr *string     `json:"close_reason,omitempty"`
	CreatedAt   time.Time      `json:"created_at"`
}

type OrderItem struct {
	ID       int      `json:"id"`
	OrderID  int      `json:"order_id"`
	MenuName string   `json:"menu_name"`
	Variants []string `json:"variants"`
	Notes    string   `json:"notes"`
	Quantity int      `json:"quantity"`
	Price    float64  `json:"price"`
	Category string   `json:"category"`
}

type Order struct {
	ID              int         `json:"id"`
	SessionID       int         `json:"session_id"`
	BuyerID         int         `json:"buyer_id"`
	BuyerName       string      `json:"buyer_name,omitempty"`
	PaymentAmount   float64     `json:"payment_amount"`
	ChangeReturned  bool        `json:"change_returned"`
	Status          string      `json:"status"`
	Items           []OrderItem `json:"items"`
	CreatedAt       time.Time   `json:"created_at"`
	UpdatedAt       time.Time   `json:"updated_at"`
}

type HistoryLog struct {
	ID                   int             `json:"id"`
	SessionID            int             `json:"session_id"`
	BuyerID              int             `json:"buyer_id"`
	BuyerNameSnapshot    string          `json:"buyer_name_snapshot"`
	SessionTitleSnapshot string          `json:"session_title_snapshot"`
	ItemsSnapshot        json.RawMessage `json:"items_snapshot"`
	PaymentAmount        float64         `json:"payment_amount"`
	ChangeReturned       bool            `json:"change_returned"`
	CreatedAt            time.Time       `json:"created_at"`
}

type MenuSuggestion struct {
	ID         int       `json:"id"`
	Name       string    `json:"name"`
	UseCount   int       `json:"use_count"`
	LastUsedAt time.Time `json:"last_used_at"`
}

type GroupedEntry struct {
	BuyerName string   `json:"buyer_name"`
	Variants  []string `json:"variants"`
	Notes     string   `json:"notes"`
	Quantity  int      `json:"quantity"`
}

type GroupedItem struct {
	MenuName string         `json:"menu_name"`
	Entries  []GroupedEntry `json:"entries"`
	Total    int            `json:"total"`
}

type WSMessage struct {
	Event   string      `json:"event"`
	Payload interface{} `json:"payload"`
}
