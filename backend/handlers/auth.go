package handlers

import (
	"time"

	"lunchbox/database"
	"lunchbox/models"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

var jwtSecret []byte

func SetJWTSecret(s string) {
	jwtSecret = []byte(s)
}

func Login(c *fiber.Ctx) error {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}

	var admin models.Admin
	err := database.DB.QueryRow(
		`SELECT id, email, password_hash, name FROM admins WHERE email=$1`, body.Email,
	).Scan(&admin.ID, &admin.Email, &admin.PasswordHash, &admin.Name)
	if err != nil {
		return c.Status(401).JSON(fiber.Map{"error": "invalid credentials"})
	}

	if err := bcrypt.CompareHashAndPassword([]byte(admin.PasswordHash), []byte(body.Password)); err != nil {
		return c.Status(401).JSON(fiber.Map{"error": "invalid credentials"})
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"admin_id": admin.ID,
		"email":    admin.Email,
		"exp":      time.Now().Add(24 * time.Hour).Unix(),
	})
	signed, err := token.SignedString(jwtSecret)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "token error"})
	}

	return c.JSON(fiber.Map{
		"token": signed,
		"admin": fiber.Map{"id": admin.ID, "email": admin.Email, "name": admin.Name},
	})
}

func Logout(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{"message": "logged out"})
}

func GetAdmins(c *fiber.Ctx) error {
	rows, err := database.DB.Query(`SELECT id, email, name, created_at FROM admins ORDER BY created_at`)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer rows.Close()

	admins := []models.Admin{}
	for rows.Next() {
		var a models.Admin
		rows.Scan(&a.ID, &a.Email, &a.Name, &a.CreatedAt)
		admins = append(admins, a)
	}
	return c.JSON(admins)
}

func CreateAdmin(c *fiber.Ctx) error {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
		Name     string `json:"name"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(body.Password), bcrypt.DefaultCost)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "hash error"})
	}
	var id int
	err = database.DB.QueryRow(
		`INSERT INTO admins (email, password_hash, name) VALUES ($1,$2,$3) RETURNING id`,
		body.Email, string(hash), body.Name,
	).Scan(&id)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}
	return c.Status(201).JSON(fiber.Map{"id": id, "email": body.Email, "name": body.Name})
}

func DeleteAdmin(c *fiber.Ctx) error {
	id := c.Params("id")
	callerID := int(c.Locals("admin_id").(float64))
	var target int
	database.DB.QueryRow(`SELECT id FROM admins WHERE id=$1`, id).Scan(&target)
	if target == callerID {
		return c.Status(400).JSON(fiber.Map{"error": "cannot delete yourself"})
	}
	database.DB.Exec(`DELETE FROM admins WHERE id=$1`, id)
	return c.SendStatus(204)
}
