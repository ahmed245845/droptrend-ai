-- =============================================================================
-- DropTrend AI — Seed Data
-- Target Database: droptrend_ai
-- Specification: Default Roles, Verified Sample Products, Suppliers & Estimates
-- =============================================================================

USE `droptrend_ai`;

SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 1. Default Roles
-- -----------------------------------------------------------------------------
INSERT INTO `roles` (`id`, `name`, `description`) VALUES
(1, 'admin', 'Full platform administrator with user management and system configuration privileges'),
(2, 'seller', 'E-commerce seller researching products, analyzing trends, and comparing suppliers')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- -----------------------------------------------------------------------------
-- 2. Default Users
-- Passwords are stored as bcrypt hashes (10 salt rounds). Rotate demo credentials before public deployment.
-- -----------------------------------------------------------------------------
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `status`) VALUES
(1, 'System Administrator', 'admin@droptrend.ai', '$2b$10$kqsrBR68GbuCNiUePF.qf.tNKxrrYPCsecRrB73pB2JECzB6DXezu', 'active'),
(2, 'Ahmad Seller', 'seller@droptrend.ai', '$2b$10$kqsrBR68GbuCNiUePF.qf.tNKxrrYPCsecRrB73pB2JECzB6DXezu', 'active'),
(3, 'Demo E-commerce Merchant', 'demo.merchant@droptrend.ai', '$2b$10$kqsrBR68GbuCNiUePF.qf.tNKxrrYPCsecRrB73pB2JECzB6DXezu', 'active')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `password_hash` = VALUES(`password_hash`);

-- -----------------------------------------------------------------------------
-- 3. User Roles Assignment
-- -----------------------------------------------------------------------------
INSERT INTO `user_roles` (`user_id`, `role_id`) VALUES
(1, 1), -- Admin user has admin role
(1, 2), -- Admin user has seller role
(2, 2), -- Ahmad Seller has seller role
(3, 2)  -- Demo Merchant has seller role
ON DUPLICATE KEY UPDATE `role_id` = VALUES(`role_id`);

-- -----------------------------------------------------------------------------
-- 4. Sample Winning Products
-- -----------------------------------------------------------------------------
INSERT INTO `products` (`id`, `title`, `description`, `category`, `base_price`, `currency`, `opportunity_score`) VALUES
(1, 'Ultra-Slim Magnetic Wireless Power Bank 10000mAh', 'Pocket-sized Qi-compatible fast charging power bank with strong magnetic attachment for iPhone and Android devices.', 'Consumer Electronics', 24.50, 'USD', 92.50),
(2, 'Ergonomic Cervical Contour Memory Foam Pillow', 'Orthopedic neck support pillow with breathable cooling silk cover for side, back, and stomach sleepers.', 'Home & Living', 32.00, 'USD', 88.00),
(3, 'Smart WiFi App-Controlled RGB Corner Floor Lamp', 'Minimalist LED color-changing ambient floor light with music sync and voice assistant compatibility.', 'Smart Home & Lighting', 39.99, 'USD', 85.75),
(4, 'Portable High-Frequency Ultrasonic Jewelry Cleaner', '45kHz professional ultrasonic vibration cleaner for eyeglasses, watches, jewelry, and retainers.', 'Gadgets & Personal Care', 18.25, 'USD', 79.50),
(5, 'Smart Bark Deterrent Ultrasonic Dog Trainer', 'Handheld rechargeable dual-ultrasonic frequency dog barking control and behavioral training device.', 'Pet Supplies', 26.80, 'USD', 91.00),
(6, 'Cold Brew Coffee Maker 1.5L Borosilicate Pitcher', 'Airtight cold drip iced coffee maker with ultra-fine removable stainless steel mesh filter.', 'Kitchenware', 21.00, 'USD', 83.25),
(7, 'Adjustable Heavy-Duty Grip Strength Trainer (10-100kg)', 'Ergonomic hand gripper with mechanical counter and adjustable resistance spring for forearm and finger recovery.', 'Fitness & Outdoor', 14.99, 'USD', 87.20),
(8, 'Rechargeable Magnetic Hand Warmer Power Bank 2-in-1', 'Split-magnetic pocket dual hand warmer with 3 temperature levels and 5000mAh backup charging capacity.', 'Consumer Electronics', 28.50, 'USD', 90.40)
ON DUPLICATE KEY UPDATE 
  `title` = VALUES(`title`),
  `base_price` = VALUES(`base_price`),
  `opportunity_score` = VALUES(`opportunity_score`);

-- -----------------------------------------------------------------------------
-- 5. Product External Sources
-- -----------------------------------------------------------------------------
INSERT INTO `product_sources` (`id`, `product_id`, `provider`, `external_id`, `source_url`, `fetched_at`) VALUES
(1, 1, 'AliExpress', 'ae_1005006421980', 'https://aliexpress.com/item/1005006421980.html', NOW()),
(2, 1, 'TikTok Shop', 'tt_us_prod_99412', 'https://shop.tiktok.com/view/product/99412', NOW()),
(3, 2, 'Amazon US Best Sellers', 'B0CQ871NKZ', 'https://amazon.com/dp/B0CQ871NKZ', NOW()),
(4, 3, 'TikTok Shop', 'tt_us_prod_44102', 'https://shop.tiktok.com/view/product/44102', NOW()),
(5, 4, 'CJ Dropshipping', 'cj_sku_cleaner_883', 'https://cjdropshipping.com/product/cleaner_883', NOW()),
(6, 5, 'AliExpress', 'ae_1005005830112', 'https://aliexpress.com/item/1005005830112.html', NOW()),
(7, 6, 'Amazon US Movers', 'B09X829FLL', 'https://amazon.com/dp/B09X829FLL', NOW()),
(8, 7, 'AliExpress', 'ae_1005006889211', 'https://aliexpress.com/item/1005006889211.html', NOW()),
(9, 8, 'TikTok Shop', 'tt_us_prod_77123', 'https://shop.tiktok.com/view/product/77123', NOW())
ON DUPLICATE KEY UPDATE `source_url` = VALUES(`source_url`), `fetched_at` = VALUES(`fetched_at`);

-- -----------------------------------------------------------------------------
-- 6. Trend Metrics
-- -----------------------------------------------------------------------------
INSERT INTO `trend_metrics` (`id`, `product_id`, `search_volume`, `growth_rate`, `sentiment_score`, `measured_at`) VALUES
(1, 1, 128500, 145.20, 0.91, NOW()),
(2, 2, 84200, 78.40, 0.88, NOW()),
(3, 3, 62000, 52.10, 0.82, NOW()),
(4, 4, 43900, 34.60, 0.77, NOW()),
(5, 5, 96400, 112.80, 0.89, NOW()),
(6, 6, 37500, 41.50, 0.85, NOW()),
(7, 7, 78000, 68.50, 0.89, NOW()),
(8, 8, 115000, 132.00, 0.93, NOW())
ON DUPLICATE KEY UPDATE 
  `search_volume` = VALUES(`search_volume`),
  `growth_rate` = VALUES(`growth_rate`),
  `sentiment_score` = VALUES(`sentiment_score`);

-- -----------------------------------------------------------------------------
-- 7. Suppliers
-- -----------------------------------------------------------------------------
INSERT INTO `suppliers` (`id`, `name`, `country`, `rating`, `contact_url`) VALUES
(1, 'Shenzhen TopTech Electronics Co., Ltd.', 'China', 4.88, 'https://toptech-sz.example.com'),
(2, 'Ningbo Comfort Home Furnishings Corp.', 'China', 4.75, 'https://ningbo-home.example.com'),
(3, 'Yiwu Smart Life Innovations Co.', 'China', 4.65, 'https://yiwu-innovations.example.com'),
(4, 'Shenzhen SoundTek Acoustic Technology', 'China', 4.82, 'https://soundtek-sz.example.com'),
(5, 'Bavaria Kitchen Craft GmbH', 'Germany', 4.95, 'https://bavaria-kitchen.example.de'),
(6, 'Global Apex Fulfillment LLC', 'United States', 4.70, 'https://globalapex-us.example.com')
ON DUPLICATE KEY UPDATE `rating` = VALUES(`rating`);

-- -----------------------------------------------------------------------------
-- 8. Supplier Offers (Comparison Matrix)
-- -----------------------------------------------------------------------------
INSERT INTO `supplier_offers` (`id`, `product_id`, `supplier_id`, `unit_price`, `moq`, `shipping_cost`, `estimated_days`, `currency`) VALUES
-- Offers for Product 1 (Magnetic Power Bank)
(1, 1, 1, 9.20, 10, 2.80, 8, 'USD'),
(2, 1, 6, 12.50, 1, 3.50, 3, 'USD'),

-- Offers for Product 2 (Cervical Contour Pillow)
(3, 2, 2, 11.40, 20, 4.20, 10, 'USD'),
(4, 2, 6, 15.80, 2, 5.00, 4, 'USD'),

-- Offers for Product 3 (RGB Floor Lamp)
(5, 3, 1, 14.80, 5, 5.50, 9, 'USD'),
(6, 3, 3, 13.90, 50, 4.90, 12, 'USD'),

-- Offers for Product 4 (Ultrasonic Cleaner)
(7, 4, 3, 6.75, 15, 2.50, 9, 'USD'),

-- Offers for Product 5 (Ultrasonic Dog Trainer)
(8, 5, 4, 8.90, 10, 2.40, 7, 'USD'),
(9, 5, 6, 12.00, 1, 3.20, 3, 'USD'),

-- Offers for Product 6 (Cold Brew Pitcher)
(10, 6, 5, 9.80, 25, 4.00, 6, 'USD'),
(11, 6, 2, 7.50, 100, 3.20, 14, 'USD'),

-- Offers for Product 7 (Grip Strength Trainer)
(12, 7, 1, 3.80, 20, 2.10, 8, 'USD'),
(13, 7, 6, 6.20, 2, 3.00, 4, 'USD'),

-- Offers for Product 8 (Hand Warmer Power Bank)
(14, 8, 3, 8.50, 10, 3.20, 9, 'USD'),
(15, 8, 6, 11.20, 1, 3.80, 3, 'USD')
ON DUPLICATE KEY UPDATE 
  `unit_price` = VALUES(`unit_price`),
  `shipping_cost` = VALUES(`shipping_cost`);

-- -----------------------------------------------------------------------------
-- 9. Saved Products (User Bookmarks)
-- -----------------------------------------------------------------------------
INSERT INTO `saved_products` (`id`, `user_id`, `product_id`, `notes`) VALUES
(1, 2, 1, 'High margin candidate for Q4 TikTok organic campaign.'),
(2, 2, 5, 'Great evergreen pet niche product. Compare supplier 4 and 6 on delivery speed.')
ON DUPLICATE KEY UPDATE `notes` = VALUES(`notes`);

-- -----------------------------------------------------------------------------
-- 10. Sample Profit Estimates (Adhering to Week 6 Domain Formulas)
-- Formula: Total Cost = Product + Shipping + Fees + Ads + Other
--          Estimated Profit = Selling - Total Cost
--          Margin = (Profit / Selling) * 100
-- -----------------------------------------------------------------------------
INSERT INTO `profit_estimates` (`id`, `user_id`, `product_id`, `selling_price`, `product_cost`, `shipping_cost`, `platform_fees`, `advertising_cost`, `other_costs`, `total_cost`, `estimated_profit`, `profit_margin`, `currency`) VALUES
-- Estimate 1: Magnetic Power Bank (Selling $49.99, Cost $9.20, Ship $2.80, Fees $3.50, Ads $10.00, Other $1.00 -> Total $26.50, Profit $23.49, Margin 46.99%)
(1, 2, 1, 49.99, 9.20, 2.80, 3.50, 10.00, 1.00, 26.50, 23.49, 46.99, 'USD'),

-- Estimate 2: Ultrasonic Dog Trainer (Selling $44.95, Cost $8.90, Ship $2.40, Fees $3.15, Ads $9.50, Other $1.00 -> Total $24.95, Profit $20.00, Margin 44.50%)
(2, 2, 5, 44.95, 8.90, 2.40, 3.15, 9.50, 1.00, 24.95, 20.00, 44.50, 'USD'),

-- Estimate 3: Cervical Pillow (Selling $59.00, Cost $11.40, Ship $4.20, Fees $4.13, Ads $14.00, Other $1.50 -> Total $35.23, Profit $23.77, Margin 40.29%)
(3, 2, 2, 59.00, 11.40, 4.20, 4.13, 14.00, 1.50, 35.23, 23.77, 40.29, 'USD')
ON DUPLICATE KEY UPDATE 
  `total_cost` = VALUES(`total_cost`),
  `estimated_profit` = VALUES(`estimated_profit`),
  `profit_margin` = VALUES(`profit_margin`);

SET FOREIGN_KEY_CHECKS = 1;

