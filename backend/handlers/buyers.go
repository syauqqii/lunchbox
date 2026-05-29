package handlers

import (
	"lunchbox/database"
	"lunchbox/models"

	"github.com/gofiber/fiber/v2"
)

func GetBuyers(c *fiber.Ctx) error {
	rows, err := database.DB.Query(`SELECT id, name, active, created_at FROM buyers ORDER BY name`)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer rows.Close()

	buyers := []models.Buyer{}
	for rows.Next() {
		var b models.Buyer
		rows.Scan(&b.ID, &b.Name, &b.Active, &b.CreatedAt)
		buyers = append(buyers, b)
	}
	return c.JSON(buyers)
}

func CreateBuyer(c *fiber.Ctx) error {
	var body struct {
		Name string `json:"name"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}
	var b models.Buyer
	err := database.DB.QueryRow(
		`INSERT INTO buyers (name) VALUES ($1) RETURNING id, name, active, created_at`,
		body.Name,
	).Scan(&b.ID, &b.Name, &b.Active, &b.CreatedAt)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(201).JSON(b)
}

func UpdateBuyer(c *fiber.Ctx) error {
	id := c.Params("id")
	var body struct {
		Name   *string `json:"name"`
		Active *bool   `json:"active"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}
	if body.Name != nil {
		database.DB.Exec(`UPDATE buyers SET name=$1 WHERE id=$2`, *body.Name, id)
	}
	if body.Active != nil {
		database.DB.Exec(`UPDATE buyers SET active=$1 WHERE id=$2`, *body.Active, id)
	}
	var b models.Buyer
	database.DB.QueryRow(`SELECT id, name, active, created_at FROM buyers WHERE id=$1`, id).
		Scan(&b.ID, &b.Name, &b.Active, &b.CreatedAt)
	return c.JSON(b)
}

func DeleteBuyer(c *fiber.Ctx) error {
	id := c.Params("id")
	database.DB.Exec(`DELETE FROM buyers WHERE id=$1`, id)
	return c.SendStatus(204)
}
