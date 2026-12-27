CREATE DATABASE IF NOT EXISTS warraq_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE warraq_db;

CREATE TABLE IF NOT EXISTS books (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  original_price DECIMAL(10, 2) DEFAULT NULL,
  rating DECIMAL(2, 1) NOT NULL DEFAULT 0,
  availability ENUM('ok', 'low', 'pre', 'out') NOT NULL DEFAULT 'ok',
  color CHAR(7) NOT NULL,
  pattern VARCHAR(30) NOT NULL,
  INDEX idx_books_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Keep inactive branch rows so their historical reservations remain intact.
CREATE TABLE IF NOT EXISTS branches (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  hours VARCHAR(120) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO branches (id, name, hours, is_active) VALUES
  (1, 'حدة — صنعاء', 'يومياً 9ص – 12م', 1),
  (2, 'كريتر — عدن', 'يومياً 10ص – 11م', 1),
  (3, 'المظفر — تعز', 'يومياً 10ص – 11م', 1);

CREATE TABLE IF NOT EXISTS reservations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  books TEXT NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  branch VARCHAR(100) NOT NULL,
  pickup_date DATE NOT NULL,
  user_id INT UNSIGNED DEFAULT NULL,
  status ENUM('pending', 'confirmed', 'ready', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  reservation_id INT UNSIGNED NOT NULL,
  status ENUM('pending', 'confirmed', 'ready', 'completed', 'cancelled') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP NULL DEFAULT NULL,
  INDEX idx_notifications_user_read (user_id, read_at, created_at),
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @schema_name = DATABASE();
SET @has_user_id = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @schema_name AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'user_id'
);
SET @ddl = IF(
  @has_user_id = 0,
  'ALTER TABLE reservations ADD COLUMN user_id INT UNSIGNED DEFAULT NULL AFTER pickup_date',
  'SELECT 1'
);
PREPARE schema_migration FROM @ddl;
EXECUTE schema_migration;
DEALLOCATE PREPARE schema_migration;

SET @has_reservation_status = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @schema_name AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'status'
);
SET @ddl = IF(
  @has_reservation_status = 0,
  'ALTER TABLE reservations ADD COLUMN status ENUM(''pending'', ''confirmed'', ''ready'', ''completed'', ''cancelled'') NOT NULL DEFAULT ''pending'' AFTER user_id',
  'SELECT 1'
);
PREPARE schema_migration FROM @ddl;
EXECUTE schema_migration;
DEALLOCATE PREPARE schema_migration;

SET @has_reservation_user_fk = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = @schema_name AND TABLE_NAME = 'reservations'
    AND CONSTRAINT_NAME = 'fk_reservations_user'
);
SET @ddl = IF(
  @has_reservation_user_fk = 0,
  'ALTER TABLE reservations ADD CONSTRAINT fk_reservations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL',
  'SELECT 1'
);
PREPARE schema_migration FROM @ddl;
EXECUTE schema_migration;
DEALLOCATE PREPARE schema_migration;

CREATE TABLE IF NOT EXISTS reservation_items (
  reservation_id INT UNSIGNED NOT NULL,
  book_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (reservation_id, book_id),
  CONSTRAINT fk_reservation_items_reservation
    FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
  CONSTRAINT fk_reservation_items_book
    FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @has_book_auto_id = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'books'
    AND COLUMN_NAME = 'id' AND EXTRA LIKE '%auto_increment%'
);
SET @has_book_item_fk = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reservation_items'
    AND CONSTRAINT_NAME = 'fk_reservation_items_book'
);
SET @ddl = IF(
  @has_book_auto_id = 0 AND @has_book_item_fk > 0,
  'ALTER TABLE reservation_items DROP FOREIGN KEY fk_reservation_items_book',
  'SELECT 1'
);
PREPARE schema_migration FROM @ddl;
EXECUTE schema_migration;
DEALLOCATE PREPARE schema_migration;

SET @ddl = IF(
  @has_book_auto_id = 0,
  'ALTER TABLE books MODIFY COLUMN id INT UNSIGNED NOT NULL AUTO_INCREMENT',
  'SELECT 1'
);
PREPARE schema_migration FROM @ddl;
EXECUTE schema_migration;
DEALLOCATE PREPARE schema_migration;

SET @has_book_item_fk = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reservation_items'
    AND CONSTRAINT_NAME = 'fk_reservation_items_book'
);
SET @ddl = IF(
  @has_book_item_fk = 0,
  'ALTER TABLE reservation_items ADD CONSTRAINT fk_reservation_items_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE RESTRICT',
  'SELECT 1'
);
PREPARE schema_migration FROM @ddl;
EXECUTE schema_migration;
DEALLOCATE PREPARE schema_migration;

CREATE TABLE IF NOT EXISTS newsletter (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  subscribed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO books
  (id, title, author, category, price, original_price, rating, availability, color, pattern)
VALUES
  (1, 'موسم الهجرة إلى الشمال', 'الطيب صالح', 'روايات', 5400, 6800, 4.8, 'ok', '#8c2f24', 'p-stripes'),
  (2, 'ثلاثية غرناطة', 'رضوى عاشور', 'روايات', 8900, NULL, 4.9, 'low', '#22334f', 'p-rays'),
  (3, 'رجال في الشمس', 'غسان كنفاني', 'روايات', 3800, NULL, 4.7, 'ok', '#a4502e', 'p-dots'),
  (4, 'مقدمة ابن خلدون', 'عبد الرحمن بن خلدون', 'فكر وفلسفة', 9600, NULL, 4.9, 'ok', '#b77f22', 'p-grid'),
  (5, 'العاقل: تاريخ مختصر للنوع البشري', 'يوفال نوح هراري', 'فكر وفلسفة', 7400, NULL, 4.6, 'ok', '#1d5c55', 'p-dots'),
  (6, 'موجز تاريخ الزمن', 'ستيفن هوكينغ', 'علوم', 6200, NULL, 4.5, 'ok', '#22334f', 'p-dots'),
  (7, 'لا تعتذر عمّا فعلت', 'محمود درويش', 'شعر', 4500, NULL, 4.9, 'low', '#5a2e46', 'p-rays'),
  (8, 'ديوان المتنبي', 'أبو الطيب المتنبي', 'شعر', 5800, NULL, 4.8, 'ok', '#1f4d3a', 'p-grid'),
  (9, 'هكذا تكلم زرادشت', 'فريدريك نيتشه', 'فكر وفلسفة', 6800, NULL, 4.4, 'ok', '#5b6236', 'p-stripes'),
  (10, 'تهافت الفلاسفة', 'أبو حامد الغزالي', 'فكر وفلسفة', 5200, NULL, 4.6, 'pre', '#1d5c55', 'p-grid'),
  (11, 'مئة عام من العزلة', 'غابرييل غارسيا ماركيز', 'روايات', 6600, NULL, 4.7, 'ok', '#5a2e46', 'p-dots'),
  (12, 'ساق البامبو', 'سعود السنعوسي', 'روايات', 4900, NULL, 4.6, 'ok', '#b77f22', 'p-rays'),
  (13, 'عائد إلى حيفا', 'غسان كنفاني', 'روايات', 3500, NULL, 4.8, 'ok', '#8c2f24', 'p-grid'),
  (14, 'رحلة ابن بطوطة', 'ابن بطوطة', 'تاريخ', 7800, NULL, 4.8, 'ok', '#1f4d3a', 'p-rays'),
  (15, 'الأيام', 'طه حسين', 'تاريخ', 4200, NULL, 4.7, 'ok', '#a4502e', 'p-stripes'),
  (16, 'الخيميائي', 'باولو كويلو', 'روايات', 3900, NULL, 4.3, 'out', '#22334f', 'p-stripes');
