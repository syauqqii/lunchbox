-- Default admin: admin@lunchbox.app / password: admin123
-- bcrypt hash of "admin123" with cost 10
INSERT INTO admins (email, password_hash, name)
VALUES (
  'admin@lunchbox.app',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  'Administrator'
) ON CONFLICT (email) DO NOTHING;

-- Sample buyers
INSERT INTO buyers (name) VALUES
  ('Andi'), ('Budi'), ('Citra'), ('Dian'), ('Eko'),
  ('Fitri'), ('Gilang'), ('Hani'), ('Irfan'), ('Joko')
ON CONFLICT (name) DO NOTHING;
