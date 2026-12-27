-- =============================================================================
-- DropTrend AI — Lab 8 Database Migration
-- Adds tables and columns for Background Jobs, Payments, Notifications,
-- and Supplier Geo-Location attributes.
-- =============================================================================

USE `droptrend_ai`;

-- Update existing suppliers with realistic verified coordinates
UPDATE `suppliers` SET `latitude` = 22.543096, `longitude` = 114.057865, `city` = 'Shenzhen', `address` = 'Futian High-Tech Industrial Park, Shenzhen' WHERE `id` = 1;
UPDATE `suppliers` SET `latitude` = 29.868336, `longitude` = 121.543990, `city` = 'Ningbo', `address` = 'Yinzhou Commercial Zone, Ningbo' WHERE `id` = 2;
UPDATE `suppliers` SET `latitude` = 29.306858, `longitude` = 120.074448, `city` = 'Yiwu', `address` = 'International Trade City District 3, Yiwu' WHERE `id` = 3;
UPDATE `suppliers` SET `latitude` = 22.543096, `longitude` = 114.057865, `city` = 'Shenzhen', `address` = 'Baoan Acoustic Technology Center, Shenzhen' WHERE `id` = 4;
UPDATE `suppliers` SET `latitude` = 48.135125, `longitude` = 11.581981, `city` = 'Munich', `address` = 'Bavaria Industrial Ring 42, Munich' WHERE `id` = 5;
UPDATE `suppliers` SET `latitude` = 34.052235, `longitude` = -118.243683, `city` = 'Los Angeles', `address` = '1200 S Harbor Blvd, San Pedro, Los Angeles, CA' WHERE `id` = 6;

-- 2. Create Table: `background_jobs` (Database-backed queue)
CREATE TABLE IF NOT EXISTS `background_jobs` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `job_type` VARCHAR(50) NOT NULL,
  `payload` TEXT DEFAULT NULL,
  `status` ENUM('pending', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'pending',
  `attempts` INT UNSIGNED NOT NULL DEFAULT 0,
  `max_attempts` INT UNSIGNED NOT NULL DEFAULT 3,
  `result` TEXT DEFAULT NULL,
  `error_message` TEXT DEFAULT NULL,
  `idempotency_key` VARCHAR(191) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `completed_at` DATETIME DEFAULT NULL,
  INDEX `idx_jobs_user_status` (`user_id`, `status`),
  INDEX `idx_jobs_status_created` (`status`, `created_at`),
  UNIQUE KEY `uk_jobs_idempotency` (`idempotency_key`),
  CONSTRAINT `fk_jobs_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create Table: `subscription_plans`
CREATE TABLE IF NOT EXISTS `subscription_plans` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `plan_code` VARCHAR(50) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `billing_interval` ENUM('month', 'year') NOT NULL DEFAULT 'month',
  `features` TEXT DEFAULT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_plans_code` (`plan_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed default plans
INSERT INTO `subscription_plans` (`id`, `plan_code`, `name`, `description`, `price`, `currency`, `billing_interval`, `features`) VALUES
(1, 'starter', 'Starter Seller Plan', 'Essential discovery telemetry, 25 saved products, standard profit calculator.', 0.00, 'USD', 'month', '["Basic Product Discovery", "Standard Opportunity Scoring", "25 Bookmarked Products", "Standard Community Support"]'),
(2, 'pro_seller', 'Pro Growth Merchant', 'Unlimited discovery, automated AI product research summaries, background tasks, supplier map coordinates.', 29.00, 'USD', 'month', '["Unlimited Product Discovery", "Full Supplier Comparison Matrix", "AI Intelligence & Summaries", "Interactive Supplier Geo-Maps", "Priority Background Jobs", "Unlimited Saved Portfolios"]'),
(3, 'enterprise_brand', 'Enterprise Brand Scale', 'Full API access, dedicated AI token quotas, custom supplier sourcing pipelines.', 79.00, 'USD', 'month', '["Everything in Pro Growth", "Batch Sourcing Automation", "Dedicated High-Throughput AI Quota", "Custom Webhooks & Alerts", "24/7 Dedicated Account Manager"]')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `price` = VALUES(`price`), `features` = VALUES(`features`);

-- 4. Create Table: `subscriptions`
CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `plan_id` INT UNSIGNED NOT NULL,
  `status` ENUM('active', 'canceled', 'past_due', 'trialing') NOT NULL DEFAULT 'active',
  `provider` VARCHAR(50) NOT NULL DEFAULT 'stripe_sandbox_mock',
  `provider_subscription_id` VARCHAR(191) DEFAULT NULL,
  `current_period_start` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `current_period_end` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_subs_user_status` (`user_id`, `status`),
  CONSTRAINT `fk_subs_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_subs_plan` FOREIGN KEY (`plan_id`)
    REFERENCES `subscription_plans` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Create Table: `payment_transactions`
CREATE TABLE IF NOT EXISTS `payment_transactions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `subscription_id` INT UNSIGNED DEFAULT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `status` ENUM('succeeded', 'failed', 'pending', 'refunded') NOT NULL DEFAULT 'pending',
  `provider` VARCHAR(50) NOT NULL DEFAULT 'stripe_sandbox_mock',
  `provider_payment_id` VARCHAR(191) DEFAULT NULL,
  `error_message` TEXT DEFAULT NULL,
  `metadata` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_payments_user_status` (`user_id`, `status`),
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Create Table: `notifications`
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `channel` ENUM('in_app', 'email', 'whatsapp') NOT NULL DEFAULT 'in_app',
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('unread', 'read', 'archived') NOT NULL DEFAULT 'unread',
  `metadata` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `read_at` DATETIME DEFAULT NULL,
  INDEX `idx_notif_user_status` (`user_id`, `status`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed default notifications for Seller A
INSERT INTO `notifications` (`id`, `user_id`, `channel`, `title`, `message`, `status`, `created_at`) VALUES
(1, 2, 'in_app', 'Welcome to DropTrend AI Lab 8', 'Explore AI research summaries, background task queues, and supplier geo-maps in your dashboard.', 'read', NOW()),
(2, 2, 'in_app', 'AI Analysis Ready', 'AI Opportunity analysis snapshot ready for Ultra-Slim Magnetic Power Bank.', 'unread', NOW())
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);
