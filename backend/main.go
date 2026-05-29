package main

import (
	"fmt"
	"log"

	"lunchbox/config"
	"lunchbox/database"
	"lunchbox/handlers"
	"lunchbox/middleware"
	"lunchbox/routes"
	ws "lunchbox/websocket"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/joho/godotenv"
)

func main() {
	godotenv.Load()
	cfg := config.Load()

	if err := database.Connect(cfg); err != nil {
		log.Fatalf("DB connect error: %v", err)
	}
	log.Println("Connected to PostgreSQL")

	middleware.SetSecret(cfg.JWTSecret)
	handlers.SetJWTSecret(cfg.JWTSecret)

	go ws.DefaultHub.Run()

	app := fiber.New(fiber.Config{
		ErrorHandler: func(c *fiber.Ctx, err error) error {
			code := fiber.StatusInternalServerError
			if e, ok := err.(*fiber.Error); ok {
				code = e.Code
			}
			return c.Status(code).JSON(fiber.Map{"error": err.Error()})
		},
	})

	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
	}))

	routes.Setup(app)

	addr := fmt.Sprintf(":%s", cfg.AppPort)
	log.Printf("Server running on %s", addr)
	log.Fatal(app.Listen(addr))
}
