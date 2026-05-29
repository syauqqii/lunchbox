package handlers

import (
	"lunchbox/database"
	"lunchbox/models"
	ws "lunchbox/websocket"

	"github.com/gofiber/fiber/v2"
)

func GetSessions(c *fiber.Ctx) error {
	rows, err := database.DB.Query(
		`SELECT id, title, date, status, close_reason, created_at FROM sessions ORDER BY created_at DESC`,
	)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer rows.Close()

	sessions := []models.Session{}
	for rows.Next() {
		var s models.Session
		rows.Scan(&s.ID, &s.Title, &s.Date, &s.Status, &s.CloseReason, &s.CreatedAt)
		if s.CloseReason.Valid {
			s.CloseReasonStr = &s.CloseReason.String
		}
		sessions = append(sessions, s)
	}
	return c.JSON(sessions)
}

func CreateSession(c *fiber.Ctx) error {
	var body struct {
		Title string `json:"title"`
		Date  string `json:"date"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}
	var s models.Session
	err := database.DB.QueryRow(
		`INSERT INTO sessions (title, date, status) VALUES ($1, $2, 'open') RETURNING id, title, date, status, created_at`,
		body.Title, body.Date,
	).Scan(&s.ID, &s.Title, &s.Date, &s.Status, &s.CreatedAt)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}
	ws.DefaultHub.Broadcast("session.updated", s)
	return c.Status(201).JSON(s)
}

func UpdateSession(c *fiber.Ctx) error {
	id := c.Params("id")
	var body struct {
		Status      *string `json:"status"`
		CloseReason *string `json:"close_reason"`
		Title       *string `json:"title"`
		Date        *string `json:"date"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}
	if body.Status != nil {
		if body.CloseReason != nil {
			database.DB.Exec(`UPDATE sessions SET status=$1, close_reason=$2 WHERE id=$3`,
				*body.Status, *body.CloseReason, id)
		} else {
			database.DB.Exec(`UPDATE sessions SET status=$1 WHERE id=$2`, *body.Status, id)
		}
	}
	if body.Title != nil {
		database.DB.Exec(`UPDATE sessions SET title=$1 WHERE id=$2`, *body.Title, id)
	}
	if body.Date != nil {
		database.DB.Exec(`UPDATE sessions SET date=$1 WHERE id=$2`, *body.Date, id)
	}

	var s models.Session
	database.DB.QueryRow(
		`SELECT id, title, date, status, close_reason, created_at FROM sessions WHERE id=$1`, id,
	).Scan(&s.ID, &s.Title, &s.Date, &s.Status, &s.CloseReason, &s.CreatedAt)
	if s.CloseReason.Valid {
		s.CloseReasonStr = &s.CloseReason.String
	}
	ws.DefaultHub.Broadcast("session.updated", s)
	return c.JSON(s)
}
