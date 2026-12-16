-- 001studio | Production MySQL / MariaDB Schema (InnoDB)
-- Run this once to initialize the database.

CREATE DATABASE IF NOT EXISTS `studio001`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `studio001`;

-- 1. Admins (authenticated via email + password_hash)
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(120) NOT NULL DEFAULT 'Store Manager',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Products Catalog
CREATE TABLE IF NOT EXISTS `products` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL,
  `fabric` VARCHAR(60) NOT NULL DEFAULT 'Linen',
  `price_lkr` DECIMAL(10,2) NOT NULL,
  `price_usd` DECIMAL(10,2) NOT NULL,
  `image_url` TEXT NOT NULL,
  `description` TEXT NOT NULL,
  `hand_feel` TEXT NOT NULL,
  `sizes` JSON NOT NULL,
  `inventory` JSON NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_products_active` (`is_active`, `fabric`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Store Settings (Singleton row id = 1)
CREATE TABLE IF NOT EXISTS `store_settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `brand_name` VARCHAR(100) NOT NULL DEFAULT '001studio',
  `whatsapp_number` VARCHAR(30) NOT NULL DEFAULT '94770000000',
  `concierge_email` VARCHAR(191) NOT NULL DEFAULT 'concierge@001studio.lk',
  `bank_details` JSON NOT NULL,
  `shipping` JSON NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Orders (Server-authoritative pricing & state machine)
CREATE TABLE IF NOT EXISTS `orders` (
  `id` CHAR(36) NOT NULL,
  `order_no` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `email` VARCHAR(191) NULL,
  `address` TEXT NOT NULL,
  `district` VARCHAR(80) NOT NULL,
  `notes` TEXT NULL,
  `subtotal_lkr` DECIMAL(10,2) NOT NULL,
  `shipping_lkr` DECIMAL(10,2) NOT NULL,
  `total_lkr` DECIMAL(10,2) NOT NULL,
  `payment_method` ENUM('card','koko','mintpay','cod','bank_transfer') NOT NULL,
  `bank_ref_no` VARCHAR(120) NULL,
  `bank_slip_path` VARCHAR(255) NULL,
  `status` ENUM(
    'pending_payment',
    'paid',
    'failed',
    'cancelled',
    'expired',
    'confirmed_cod',
    'awaiting_bank_transfer',
    'shipped',
    'delivered',
    'refunded'
  ) NOT NULL DEFAULT 'pending_payment',
  `expires_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_orders_order_no` (`order_no`),
  KEY `idx_orders_status_expires` (`status`, `expires_at`),
  KEY `idx_orders_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Order Items (Snapshotted title & unit price)
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` CHAR(36) NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `size` VARCHAR(16) NOT NULL,
  `qty` INT UNSIGNED NOT NULL,
  `unit_price_lkr` DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Payment Events (Idempotent webhook log)
CREATE TABLE IF NOT EXISTS `payment_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `provider` VARCHAR(40) NOT NULL,
  `provider_ref` VARCHAR(120) NOT NULL,
  `status` VARCHAR(40) NOT NULL,
  `order_id` CHAR(36) NULL,
  `payload` JSON NULL,
  `received_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_payment_event` (`provider`, `provider_ref`, `status`),
  KEY `idx_payment_events_order` (`order_id`),
  CONSTRAINT `fk_payment_events_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Rate Limits (Lightweight MySQL-backed rate limiter)
CREATE TABLE IF NOT EXISTS `rate_limits` (
  `ip_hash` CHAR(64) NOT NULL,
  `endpoint` VARCHAR(60) NOT NULL,
  `window_start` INT UNSIGNED NOT NULL,
  `hits` INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (`ip_hash`, `endpoint`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed default store settings
INSERT INTO `store_settings` (`id`, `brand_name`, `whatsapp_number`, `concierge_email`, `bank_details`, `shipping`)
VALUES (
  1,
  '001studio',
  '94770000000',
  'concierge@001studio.lk',
  JSON_OBJECT(
    'bankName', 'Commercial Bank of Ceylon PLC',
    'accountName', '001studio (Pvt) Ltd',
    'accountNumber', '1000-8492-3810',
    'branch', 'City Branch, Sri Lanka',
    'branchCode', '001',
    'swiftCode', 'CCEYLKX'
  ),
  JSON_OBJECT(
    'westernProvinceRate', 350,
    'localRate', 350,
    'outstationRate', 450,
    'freeShippingThreshold', 15000
  )
) ON DUPLICATE KEY UPDATE `id` = `id`;

-- Seed initial 6 garments if products table is empty
INSERT INTO `products` (`id`, `title`, `fabric`, `price_lkr`, `price_usd`, `image_url`, `description`, `hand_feel`, `sizes`, `inventory`, `is_active`)
SELECT * FROM (
  SELECT 1 AS id, 'Colombo Minimalist Linen Shift Dress' AS title, 'Linen' AS fabric, 7450.00 AS price_lkr, 24.50 AS price_usd,
         'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800' AS image_url,
         'An effortlessly chic shift dress tailored from 100% breathable tropical linen. Features clean architectural lines designed for effortless day-to-evening transitions.' AS description,
         'Airy, natural flax texture with a soft garment-washed hand-feel that breathes exceptionally well in humid tropical weather.' AS hand_feel,
         '["XS","S","M","L","XL","2XL","3XL"]' AS sizes,
         '{"XS":10,"S":15,"M":20,"L":18,"XL":12,"2XL":8,"3XL":5}' AS inventory,
         1 AS is_active
  UNION ALL
  SELECT 2, 'Kandy Combed Cotton Wrap Blouse', 'Cotton', 5800.00, 19.00,
         'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800',
         'Expertly cut from premium combed cotton with a flattering wrap silhouette and adjustable waist tie. Crisp structure combined with skin-friendly softness.',
         'Ultra-smooth combed cotton weave with a gentle crispness and excellent moisture absorption.',
         '["XS","S","M","L","XL","2XL","3XL"]',
         '{"XS":12,"S":18,"M":22,"L":14,"XL":10,"2XL":6,"3XL":4}', 1
  UNION ALL
  SELECT 3, 'Galle Fort Poly-Blend Pleated Trouser', 'Poly', 8200.00, 27.00,
         'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=800',
         'Sleek, wrinkle-resistant performance poly-blend trousers with tailored front pleats. Designed for all-day boardroom comfort and evening dining.',
         'Silky, fluid drape with a cool-to-touch finish and zero wrinkle memory.',
         '["XS","S","M","L","XL","2XL","3XL"]',
         '{"XS":8,"S":14,"M":16,"L":15,"XL":8,"2XL":5,"3XL":3}', 1
  UNION ALL
  SELECT 4, 'Sigiriya Linen Utility Midi Skirt', 'Linen', 6900.00, 22.50,
         'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&q=80&w=800',
         'A high-waisted utility midi skirt featuring organic coconut shell buttons and deep functional pockets. Crafted from sturdy linen-cotton blend.',
         'Substantial flax weight with a softened touch that becomes suppler with every wash.',
         '["XS","S","M","L","XL","2XL","3XL"]',
         '{"XS":10,"S":12,"M":15,"L":12,"XL":9,"2XL":4,"3XL":2}', 1
  UNION ALL
  SELECT 5, 'Ella Breeze Cotton Oversized Shirt', 'Cotton', 6200.00, 20.50,
         'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&q=80&w=800',
         'The ultimate relaxed-fit button-down shirt. Breathable, versatile, and expertly tailored with dropped shoulders for effortless layering.',
         'Crisp yet butter-soft poplin cotton that sits lightly on the skin without clinging.',
         '["XS","S","M","L","XL","2XL","3XL"]',
         '{"XS":15,"S":20,"M":25,"L":20,"XL":14,"2XL":7,"3XL":5}', 1
  UNION ALL
  SELECT 6, 'Bentota Evening Poly-Satin Slip Dress', 'Poly', 8900.00, 29.50,
         'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&q=80&w=800',
         'An exquisite satin-finish poly slip dress that drapes impeccably. Lightweight, luxurious, and designed to turn heads under evening lights.',
         'Liquid-smooth satin weave with a subtle sheen and feather-light weightlessness.',
         '["XS","S","M","L","XL","2XL","3XL"]',
         '{"XS":6,"S":10,"M":12,"L":10,"XL":6,"2XL":3,"3XL":2}', 1
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM `products` LIMIT 1);
