# 🍱 Lunchbox

Realtime office lunch ordering web app.

**Stack:** Go Fiber · React + Vite · PostgreSQL · WebSocket · JWT

---

## Quick Start

### 1. PostgreSQL
`
```bash
# Install PostgreSQL (Ubuntu/Debian)
sudo apt install postgresql postgresql-contrib

# Create database
sudo -u postgres psql
CREATE DATABASE lunchbox;
\q

# Run migrations
psql -U postgres -d lunchbox -f migrations/001_init.sql
psql -U postgres -d lunchbox -f migrations/002_seed.sql
```

Default admin setelah seed: `admin@lunchbox.app` / `admin123`

---

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env dengan credentials DB kamu

go mod tidy
go run main.go
# atau build: go build -o lunchbox && ./lunchbox
```

Backend berjalan di `localhost:8080`.

---

### 3. Frontend (dev)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend dev server di `localhost:5173` (auto proxy ke backend).

### Frontend (production build)

```bash
cd frontend
npm run build
# Output: frontend/dist/
```

---

## Deployment di VPS (tanpa Docker)

### Backend sebagai systemd service

```ini
# /etc/systemd/system/lunchbox.service
[Unit]
Description=Lunchbox Backend
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/lunchbox/backend
ExecStart=/opt/lunchbox/backend/lunchbox
Restart=on-failure
EnvironmentFile=/opt/lunchbox/backend/.env

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable lunchbox
sudo systemctl start lunchbox
```

### Nginx Config

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Serve frontend static files
    root /opt/lunchbox/frontend/dist;
    index index.html;

    # React SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API ke backend
    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Proxy WebSocket
    location /ws {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }
}
```

```bash
sudo nginx -t && sudo nginx -s reload
```

---

## Folder Structure

```
lunchbox/
├── backend/
│   ├── main.go
│   ├── go.mod
│   ├── .env.example
│   ├── config/        # App config from env
│   ├── database/      # PostgreSQL connection
│   ├── handlers/      # HTTP handlers
│   ├── middleware/     # JWT auth middleware
│   ├── models/        # Data models
│   ├── routes/        # Route registration
│   └── websocket/     # WS hub (goroutine-safe channels)
├── frontend/
│   ├── src/
│   │   ├── pages/     # Home, SessionPage, admin/*
│   │   ├── components/ # OrderForm, GroupedView, etc.
│   │   ├── store/     # Zustand (auth, session, settings)
│   │   ├── hooks/     # useWebSocket (auto-reconnect)
│   │   ├── i18n/      # id, en, ja, zh translations
│   │   ├── lib/       # api.ts (axios), utils.ts
│   │   └── types/     # TypeScript interfaces
│   └── ...
└── migrations/
    ├── 001_init.sql   # Schema + triggers
    └── 002_seed.sql   # Default admin + sample buyers
```

---

## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | — | Login admin |
| GET | `/api/buyers` | — | List buyers |
| POST | `/api/buyers` | Admin | Create buyer |
| GET | `/api/sessions` | — | List sessions |
| POST | `/api/sessions` | Admin | Create session |
| PATCH | `/api/sessions/:id` | Admin | Update/close session |
| GET | `/api/sessions/:id/orders` | — | Orders in session |
| GET | `/api/sessions/:id/orders/grouped` | — | Grouped by menu |
| POST | `/api/orders` | — | Submit order |
| PUT | `/api/orders/:id` | — | Edit order |
| DELETE | `/api/orders/:id` | — | Delete order |
| PATCH | `/api/orders/:id/status` | Admin | Update order status |
| PATCH | `/api/orders/:id/change` | Admin | Mark change settled |
| GET | `/api/history` | — | History log |
| GET | `/api/menu-suggestions?q=` | — | Autocomplete |
| GET | `/ws` | — | WebSocket |

## WebSocket Events

```
order.created   → {order}
order.updated   → {order}
order.deleted   → {order_id}
order.status    → {order_id, status}
order.change    → {order_id, change_returned}
session.updated → {session}
history.created → {history_entry}
```
