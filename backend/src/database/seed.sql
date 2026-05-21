-- Seed initial DineFlow AI data
-- Pre-hashed password for all staff is 'password123' -> '$2a$10$wK1mB5qJ7a89qTq7Tq7Tq.rU8yTz6V3h4eR/h/nU0lD8Xo0P2C3N2'

-- 1. Insert Users & Staff
INSERT INTO users (name, email, password, role) VALUES
('Alex Owner (Admin)', 'admin@dineflow.com', '$2a$10$wK1mB5qJ7a89qTq7Tq7Tq.rU8yTz6V3h4eR/h/nU0lD8Xo0P2C3N2', 'admin'),
('Sarah Waiter', 'waiter@dineflow.com', '$2a$10$wK1mB5qJ7a89qTq7Tq7Tq.rU8yTz6V3h4eR/h/nU0lD8Xo0P2C3N2', 'waiter'),
('Chef Gordon', 'kitchen@dineflow.com', '$2a$10$wK1mB5qJ7a89qTq7Tq7Tq.rU8yTz6V3h4eR/h/nU0lD8Xo0P2C3N2', 'kitchen'),
('Jane Customer', 'customer@dineflow.com', '$2a$10$wK1mB5qJ7a89qTq7Tq7Tq.rU8yTz6V3h4eR/h/nU0lD8Xo0P2C3N2', 'customer');

-- 2. Insert Restaurant Tables Layout
INSERT INTO restaurant_tables (table_number, capacity, status, coordinate_x, coordinate_y) VALUES
(1, 2, 'available', 15, 15),
(2, 2, 'available', 15, 50),
(3, 4, 'available', 50, 15),
(4, 4, 'occupied', 50, 50),
(5, 6, 'reserved', 80, 15),
(6, 8, 'available', 80, 50);

-- 3. Insert Premium Menu Items
INSERT INTO menu_items (name, description, price, category, image_url) VALUES
('Truffle Arancini', 'Crispy risotto balls filled with wild mushrooms and black truffle, served with garlic aioli.', 14.50, 'appetizer', 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?w=500'),
('Burrata & Heirloom Tomato', 'Creamy burrata pugliese, organic heirloom tomatoes, basil pesto, and aged balsamic glaze.', 16.00, 'appetizer', 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?w=500'),
('Wagyu Beef Burger', '8oz American Wagyu beef, sharp white cheddar, caramelized onions, and house burger sauce on brioche bun.', 24.50, 'main', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500'),
('Pan-Seared Chilean Sea Bass', 'Served over wild mushroom risotto, baby asparagus, and a delicate saffron butter emulsion.', 38.00, 'main', 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500'),
('Linguine Alle Vongole', 'Fresh linguine tossed with baby clams, white wine, garlic, red pepper flakes, and extra virgin olive oil.', 26.00, 'main', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500'),
('Signature Lava Cake', 'Warm dark chocolate cake with a molten center, served with Madagascan vanilla bean gelato.', 12.00, 'dessert', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500'),
('Espresso Martini Creme Brulee', 'Classic rich custard infused with Kahlua and espresso, topped with a caramelized sugar shell.', 11.50, 'dessert', 'https://images.unsplash.com/photo-1516685018646-549198525c1b?w=500'),
('Old Fashioned Smoked Bourbon', 'Premium rye bourbon, Angostura bitters, demerara sugar, cold-smoked with hickory wood.', 15.00, 'beverage', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=500'),
('Fresh Hibiscus Lemonade', 'Organic steeped hibiscus blossoms, freshly squeezed lemon juice, and pure agave nectar.', 6.50, 'beverage', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500');

-- 4. Seed a Reservation
INSERT INTO reservations (customer_id, table_id, reservation_date, reservation_time, party_size, status, notes) VALUES
(4, 5, CURRENT_DATE, '19:30:00', 4, 'approved', 'Anniversary dinner. Prefer window seat.');

-- 5. Seed an Order
INSERT INTO orders (customer_id, table_id, waiter_id, total_amount, status) VALUES
(4, 4, 2, 55.00, 'cooking'),
(NULL, 5, 2, 30.00, 'pending');

-- 6. Seed Order Items
INSERT INTO order_items (order_id, menu_item_id, quantity, price, special_instructions, status) VALUES
(1, 3, 1, 24.50, 'Medium rare, no onions', 'cooking'),
(1, 1, 2, 14.50, 'Extra aioli', 'ready'),
(2, 8, 2, 15.00, 'Well smoked', 'pending');

-- 7. Seed Notifications
INSERT INTO notifications (user_id, message, type) VALUES
(1, 'New table reservation placed for Table 5', 'reservation');
