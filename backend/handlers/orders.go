package handlers

import (
	"database/sql"
	"encoding/json"
	"strings"

	"lunchbox/database"
	"lunchbox/models"
	ws "lunchbox/websocket"

	"github.com/gofiber/fiber/v2"
	"github.com/lib/pq"
)

func GetOrders(c *fiber.Ctx) error {
	sessionID := c.Params("id")
	rows, err := database.DB.Query(`
		SELECT o.id, o.session_id, o.buyer_id, b.name, o.payment_amount, o.change_returned, o.status, o.created_at, o.updated_at
		FROM orders o JOIN buyers b ON b.id = o.buyer_id
		WHERE o.session_id = $1 ORDER BY o.created_at
	`, sessionID)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer rows.Close()

	orders := []models.Order{}
	for rows.Next() {
		var o models.Order
		rows.Scan(&o.ID, &o.SessionID, &o.BuyerID, &o.BuyerName, &o.PaymentAmount, &o.ChangeReturned, &o.Status, &o.CreatedAt, &o.UpdatedAt)
		o.Items = fetchItems(o.ID)
		orders = append(orders, o)
	}
	return c.JSON(orders)
}

func GetGroupedOrders(c *fiber.Ctx) error {
	sessionID := c.Params("id")
	rows, err := database.DB.Query(`
		SELECT oi.menu_name, b.name, oi.variants, oi.notes, oi.quantity
		FROM order_items oi
		JOIN orders o ON o.id = oi.order_id
		JOIN buyers b ON b.id = o.buyer_id
		WHERE o.session_id = $1
		ORDER BY oi.menu_name, b.name
	`, sessionID)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer rows.Close()

	groupMap := map[string]*models.GroupedItem{}
	groupOrder := []string{}

	for rows.Next() {
		var menuName, buyerName, notes string
		var variants pq.StringArray
		var qty int
		rows.Scan(&menuName, &buyerName, &variants, &notes, &qty)

		key := strings.ToLower(strings.TrimSpace(menuName))
		if _, exists := groupMap[key]; !exists {
			groupMap[key] = &models.GroupedItem{MenuName: menuName}
			groupOrder = append(groupOrder, key)
		}
		groupMap[key].Entries = append(groupMap[key].Entries, models.GroupedEntry{
			BuyerName: buyerName,
			Variants:  []string(variants),
			Notes:     notes,
			Quantity:  qty,
		})
		groupMap[key].Total += qty
	}

	result := make([]models.GroupedItem, 0, len(groupOrder))
	for _, k := range groupOrder {
		result = append(result, *groupMap[k])
	}
	return c.JSON(result)
}

func CreateOrder(c *fiber.Ctx) error {
	var body struct {
		SessionID     int              `json:"session_id"`
		BuyerID       int              `json:"buyer_id"`
		PaymentAmount float64          `json:"payment_amount"`
		Items         []models.OrderItem `json:"items"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}

	// Check session is open
	var status string
	database.DB.QueryRow(`SELECT status FROM sessions WHERE id=$1`, body.SessionID).Scan(&status)
	if status != "open" {
		return c.Status(400).JSON(fiber.Map{"error": "session is closed"})
	}

	tx, err := database.DB.Begin()
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}
	defer tx.Rollback()

	var orderID int
	err = tx.QueryRow(
		`INSERT INTO orders (session_id, buyer_id, payment_amount, change_returned, status)
		 VALUES ($1, $2, $3, false, 'ordered') RETURNING id`,
		body.SessionID, body.BuyerID, body.PaymentAmount,
	).Scan(&orderID)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}

	for _, item := range body.Items {
		variants := pq.StringArray(item.Variants)
		tx.Exec(
			`INSERT INTO order_items (order_id, menu_name, variants, notes, quantity, price, category)
			 VALUES ($1,$2,$3,$4,$5,$6,$7)`,
			orderID, item.MenuName, variants, item.Notes, item.Quantity, item.Price, item.Category,
		)
		upsertMenuSuggestion(item.MenuName)
	}

	tx.Commit()

	order := fetchOrder(orderID)
	ws.DefaultHub.Broadcast("order.created", order)
	insertHistoryLog(order)
	return c.Status(201).JSON(order)
}

func UpdateOrder(c *fiber.Ctx) error {
	id := c.Params("id")
	var body struct {
		PaymentAmount float64            `json:"payment_amount"`
		Items         []models.OrderItem `json:"items"`
	}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "invalid body"})
	}

	// Check session open
	var status string
	database.DB.QueryRow(`SELECT s.status FROM sessions s JOIN orders o ON o.session_id=s.id WHERE o.id=$1`, id).Scan(&status)
	if status != "open" {
		return c.Status(400).JSON(fiber.Map{"error": "session is closed"})
	}

	tx, _ := database.DB.Begin()
	defer tx.Rollback()

	tx.Exec(`UPDATE orders SET payment_amount=$1, updated_at=now() WHERE id=$2`, body.PaymentAmount, id)
	tx.Exec(`DELETE FROM order_items WHERE order_id=$1`, id)
	for _, item := range body.Items {
		variants := pq.StringArray(item.Variants)
		tx.Exec(
			`INSERT INTO order_items (order_id, menu_name, variants, notes, quantity, price, category)
			 VALUES ($1,$2,$3,$4,$5,$6,$7)`,
			id, item.MenuName, variants, item.Notes, item.Quantity, item.Price, item.Category,
		)
		upsertMenuSuggestion(item.MenuName)
	}
	tx.Commit()

	var orderIDInt int
	database.DB.QueryRow(`SELECT id FROM orders WHERE id=$1`, id).Scan(&orderIDInt)
	order := fetchOrder(orderIDInt)
	ws.DefaultHub.Broadcast("order.updated", order)
	return c.JSON(order)
}

func DeleteOrder(c *fiber.Ctx) error {
	id := c.Params("id")
	// Check session open
	var status string
	database.DB.QueryRow(`SELECT s.status FROM sessions s JOIN orders o ON o.session_id=s.id WHERE o.id=$1`, id).Scan(&status)
	if status != "open" {
		return c.Status(400).JSON(fiber.Map{"error": "session is closed"})
	}
	database.DB.Exec(`DELETE FROM order_items WHERE order_id=$1`, id)
	database.DB.Exec(`DELETE FROM orders WHERE id=$1`, id)
	ws.DefaultHub.Broadcast("order.deleted", fiber.Map{"order_id": id})
	return c.SendStatus(204)
}

func UpdateOrderStatus(c *fiber.Ctx) error {
	id := c.Params("id")
	var body struct {
		Status string `json:"status"`
	}
	c.BodyParser(&body)
	database.DB.Exec(`UPDATE orders SET status=$1, updated_at=now() WHERE id=$2`, body.Status, id)
	ws.DefaultHub.Broadcast("order.status", fiber.Map{"order_id": id, "status": body.Status})
	return c.JSON(fiber.Map{"order_id": id, "status": body.Status})
}

func UpdateOrderChange(c *fiber.Ctx) error {
	id := c.Params("id")
	var body struct {
		ChangeReturned bool `json:"change_returned"`
	}
	c.BodyParser(&body)
	database.DB.Exec(`UPDATE orders SET change_returned=$1, updated_at=now() WHERE id=$2`, body.ChangeReturned, id)
	ws.DefaultHub.Broadcast("order.change", fiber.Map{"order_id": id, "change_returned": body.ChangeReturned})
	return c.JSON(fiber.Map{"order_id": id, "change_returned": body.ChangeReturned})
}

func fetchItems(orderID int) []models.OrderItem {
	rows, err := database.DB.Query(
		`SELECT id, order_id, menu_name, variants, notes, quantity, price, category FROM order_items WHERE order_id=$1`,
		orderID,
	)
	if err != nil {
		return []models.OrderItem{}
	}
	defer rows.Close()
	items := []models.OrderItem{}
	for rows.Next() {
		var item models.OrderItem
		var variants pq.StringArray
		rows.Scan(&item.ID, &item.OrderID, &item.MenuName, &variants, &item.Notes, &item.Quantity, &item.Price, &item.Category)
		item.Variants = []string(variants)
		items = append(items, item)
	}
	return items
}

func fetchOrder(id int) models.Order {
	var o models.Order
	database.DB.QueryRow(`
		SELECT o.id, o.session_id, o.buyer_id, b.name, o.payment_amount, o.change_returned, o.status, o.created_at, o.updated_at
		FROM orders o JOIN buyers b ON b.id=o.buyer_id WHERE o.id=$1`, id,
	).Scan(&o.ID, &o.SessionID, &o.BuyerID, &o.BuyerName, &o.PaymentAmount, &o.ChangeReturned, &o.Status, &o.CreatedAt, &o.UpdatedAt)
	o.Items = fetchItems(id)
	return o
}

func upsertMenuSuggestion(name string) {
	database.DB.Exec(`
		INSERT INTO menu_suggestions (name, use_count, last_used_at) VALUES ($1, 1, now())
		ON CONFLICT (name) DO UPDATE SET use_count = menu_suggestions.use_count + 1, last_used_at = now()
	`, strings.ToLower(strings.TrimSpace(name)))
}

func insertHistoryLog(order models.Order) {
	itemsJSON, _ := json.Marshal(order.Items)
	var sessionTitle string
	database.DB.QueryRow(`SELECT title FROM sessions WHERE id=$1`, order.SessionID).Scan(&sessionTitle)
	row := database.DB.QueryRow(`
		INSERT INTO history_log (session_id, buyer_id, buyer_name_snapshot, session_title_snapshot, items_snapshot, payment_amount, change_returned)
		VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, created_at`,
		order.SessionID, order.BuyerID, order.BuyerName, sessionTitle, string(itemsJSON), order.PaymentAmount, order.ChangeReturned,
	)
	var h models.HistoryLog
	if err := row.Scan(&h.ID, &h.CreatedAt); err == nil {
		h.SessionID = order.SessionID
		h.BuyerID = order.BuyerID
		h.BuyerNameSnapshot = order.BuyerName
		h.SessionTitleSnapshot = sessionTitle
		h.ItemsSnapshot = itemsJSON
		h.PaymentAmount = order.PaymentAmount
		h.ChangeReturned = order.ChangeReturned
		ws.DefaultHub.Broadcast("history.created", h)
	}
}

// silence unused import
var _ = sql.ErrNoRows
