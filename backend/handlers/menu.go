package handlers

import (
	"lunchbox/database"
	"lunchbox/models"

	"github.com/gofiber/fiber/v2"
)

func GetMenuSuggestions(c *fiber.Ctx) error {
	q := c.Query("q")
	if len(q) < 2 {
		return c.JSON([]models.MenuSuggestion{})
	}
	rows, err := database.DB.Query(
		`SELECT id, name, use_count, last_used_at FROM menu_suggestions WHERE name ILIKE $1 ORDER BY use_count DESC LIMIT 8`,
		q+"%",
	)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer rows.Close()

	suggestions := []models.MenuSuggestion{}
	for rows.Next() {
		var s models.MenuSuggestion
		rows.Scan(&s.ID, &s.Name, &s.UseCount, &s.LastUsedAt)
		suggestions = append(suggestions, s)
	}
	return c.JSON(suggestions)
}
