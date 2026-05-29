package handlers

import (
	"lunchbox/database"
	"lunchbox/models"

	"github.com/gofiber/fiber/v2"
)

func GetHistory(c *fiber.Ctx) error {
	sessionID := c.Query("session_id")
	var rows interface{ Next() bool; Scan(...interface{}) error; Close() error }
	var err error

	if sessionID != "" {
		rows, err = database.DB.Query(`
			SELECT id, session_id, buyer_id, buyer_name_snapshot, session_title_snapshot, items_snapshot, payment_amount, change_returned, created_at
			FROM history_log WHERE session_id=$1 ORDER BY created_at DESC
		`, sessionID)
	} else {
		rows, err = database.DB.Query(`
			SELECT id, session_id, buyer_id, buyer_name_snapshot, session_title_snapshot, items_snapshot, payment_amount, change_returned, created_at
			FROM history_log ORDER BY created_at DESC LIMIT 100
		`)
	}
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer rows.Close()

	logs := []models.HistoryLog{}
	for rows.Next() {
		var h models.HistoryLog
		var itemsJSON []byte
		rows.Scan(&h.ID, &h.SessionID, &h.BuyerID, &h.BuyerNameSnapshot, &h.SessionTitleSnapshot, &itemsJSON, &h.PaymentAmount, &h.ChangeReturned, &h.CreatedAt)
		h.ItemsSnapshot = itemsJSON
		logs = append(logs, h)
	}
	return c.JSON(logs)
}
