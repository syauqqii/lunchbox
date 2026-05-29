package routes

import (
	"lunchbox/handlers"
	"lunchbox/middleware"

	fiberws "github.com/gofiber/contrib/websocket"
	"github.com/gofiber/fiber/v2"
	ws "lunchbox/websocket"
)

func Setup(app *fiber.App) {
	api := app.Group("/api")

	// Auth
	api.Post("/auth/login", handlers.Login)
	api.Post("/auth/logout", handlers.Logout)

	// Buyers (public read, admin write)
	api.Get("/buyers", handlers.GetBuyers)
	api.Post("/buyers", middleware.AdminOnly, handlers.CreateBuyer)
	api.Put("/buyers/:id", middleware.AdminOnly, handlers.UpdateBuyer)
	api.Delete("/buyers/:id", middleware.AdminOnly, handlers.DeleteBuyer)

	// Sessions
	api.Get("/sessions", handlers.GetSessions)
	api.Post("/sessions", middleware.AdminOnly, handlers.CreateSession)
	api.Patch("/sessions/:id", middleware.AdminOnly, handlers.UpdateSession)

	// Orders
	api.Get("/sessions/:id/orders", handlers.GetOrders)
	api.Get("/sessions/:id/orders/grouped", handlers.GetGroupedOrders)
	api.Post("/orders", handlers.CreateOrder)
	api.Put("/orders/:id", handlers.UpdateOrder)
	api.Delete("/orders/:id", handlers.DeleteOrder)
	api.Patch("/orders/:id/status", middleware.AdminOnly, handlers.UpdateOrderStatus)
	api.Patch("/orders/:id/change", middleware.AdminOnly, handlers.UpdateOrderChange)

	// History & suggestions
	api.Get("/history", handlers.GetHistory)
	api.Get("/menu-suggestions", handlers.GetMenuSuggestions)

	// Admin accounts
	api.Get("/admins", middleware.AdminOnly, handlers.GetAdmins)
	api.Post("/admins", middleware.AdminOnly, handlers.CreateAdmin)
	api.Delete("/admins/:id", middleware.AdminOnly, handlers.DeleteAdmin)

	// WebSocket
	app.Use("/ws", func(c *fiber.Ctx) error {
		if fiberws.IsWebSocketUpgrade(c) {
			return c.Next()
		}
		return fiber.ErrUpgradeRequired
	})
	app.Get("/ws", fiberws.New(func(c *fiberws.Conn) {
		ws.DefaultHub.ServeWS(c)
	}))
}
