-- ============================================
-- Courier Management System - Database Schema
-- MySQL 8.0+
-- ============================================

CREATE DATABASE IF NOT EXISTS courier_management;
USE courier_management;

-- ============================================
-- 1. USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'customer', 'courier') DEFAULT 'customer',
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 2. PARCELS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS parcels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tracking_number VARCHAR(20) UNIQUE NOT NULL,
    sender_id INT NOT NULL,
    receiver_name VARCHAR(100) NOT NULL,
    receiver_phone VARCHAR(20) NOT NULL,
    receiver_address TEXT NOT NULL,
    receiver_city VARCHAR(50),
    receiver_zip VARCHAR(10),
    weight DECIMAL(10,2),
    dimensions VARCHAR(50),
    description TEXT,
    status ENUM('pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'returned', 'cancelled') DEFAULT 'pending',
    priority ENUM('standard', 'express', 'overnight') DEFAULT 'standard',
    estimated_delivery DATE,
    actual_delivery DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_parcels_tracking (tracking_number),
    INDEX idx_parcels_sender (sender_id),
    INDEX idx_parcels_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 3. COURIERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS couriers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_type VARCHAR(50),
    license_plate VARCHAR(20),
    current_location VARCHAR(255),
    is_available BOOLEAN DEFAULT TRUE,
    rating DECIMAL(3,2) DEFAULT 0.00,
    total_deliveries INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_couriers_user (user_id),
    INDEX idx_couriers_available (is_available)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 4. ASSIGNMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    parcel_id INT NOT NULL,
    courier_id INT NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    picked_up_at DATETIME,
    delivered_at DATETIME,
    status ENUM('assigned', 'in_progress', 'completed', 'failed') DEFAULT 'assigned',
    notes TEXT,
    FOREIGN KEY (parcel_id) REFERENCES parcels(id) ON DELETE CASCADE,
    FOREIGN KEY (courier_id) REFERENCES couriers(id) ON DELETE CASCADE,
    INDEX idx_assignments_parcel (parcel_id),
    INDEX idx_assignments_courier (courier_id),
    INDEX idx_assignments_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 5. TRACKING HISTORY TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tracking_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    parcel_id INT NOT NULL,
    status VARCHAR(50) NOT NULL,
    location VARCHAR(255),
    description TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parcel_id) REFERENCES parcels(id) ON DELETE CASCADE,
    INDEX idx_tracking_parcel (parcel_id),
    INDEX idx_tracking_timestamp (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 6. BRANCHES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS branches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    manager_id INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_branches_city (city),
    INDEX idx_branches_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 7. PRICING TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS pricing (
    id INT AUTO_INCREMENT PRIMARY KEY,
    weight_min DECIMAL(10,2) NOT NULL,
    weight_max DECIMAL(10,2) NOT NULL,
    base_price DECIMAL(10,2) NOT NULL,
    per_km_rate DECIMAL(10,2) DEFAULT 0.00,
    priority_multiplier DECIMAL(3,2) DEFAULT 1.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 8. PAYMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    parcel_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('cash', 'card', 'online') DEFAULT 'cash',
    payment_status ENUM('pending', 'completed', 'refunded') DEFAULT 'pending',
    transaction_id VARCHAR(100),
    paid_at DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parcel_id) REFERENCES parcels(id) ON DELETE CASCADE,
    INDEX idx_payments_parcel (parcel_id),
    INDEX idx_payments_status (payment_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- SEED DATA
-- ============================================

-- Password for all users: password123
INSERT INTO users (username, email, password_hash, role, phone, address) VALUES
('admin', 'admin@courier.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '+1-555-0100', '123 Admin Street, HQ City'),
('manager1', 'manager@courier.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '+1-555-0101', '456 Manager Ave, HQ City'),
('john_doe', 'john@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', '+1-555-0201', '789 Oak Lane, Springfield'),
('jane_smith', 'jane@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', '+1-555-0202', '321 Elm Street, Shelbyville'),
('bob_wilson', 'bob@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', '+1-555-0203', '654 Pine Road, Capital City'),
('courier_ali', 'ali@courier.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'courier', '+1-555-0301', '111 Fast Lane, Delivery Town'),
('courier_sara', 'sara@courier.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'courier', '+1-555-0302', '222 Speed Ave, Delivery Town'),
('courier_mike', 'mike@courier.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'courier', '+1-555-0303', '333 Quick Blvd, Delivery Town');

INSERT INTO couriers (user_id, vehicle_type, license_plate, current_location, is_available, rating, total_deliveries) VALUES
(6, 'Motorcycle', 'MC-1234', 'Downtown Hub', TRUE, 4.80, 156),
(7, 'Van', 'VN-5678', 'North Branch', TRUE, 4.65, 203),
(8, 'Bicycle', 'BK-0001', 'City Center', FALSE, 4.90, 89);

INSERT INTO branches (name, address, city, phone, manager_id, is_active) VALUES
('Main Hub', '100 Central Plaza', 'New York', '+1-555-1000', 1, TRUE),
('North Branch', '200 North Avenue', 'Boston', '+1-555-1001', 2, TRUE),
('South Branch', '300 South Boulevard', 'Philadelphia', '+1-555-1002', NULL, TRUE),
('West Branch', '400 West Drive', 'Chicago', '+1-555-1003', NULL, TRUE),
('East Branch', '500 East Road', 'Newark', '+1-555-1004', NULL, FALSE);

INSERT INTO pricing (weight_min, weight_max, base_price, per_km_rate, priority_multiplier) VALUES
(0.00, 1.00, 5.99, 0.50, 1.00),
(1.01, 5.00, 9.99, 0.75, 1.00),
(5.01, 10.00, 14.99, 1.00, 1.00),
(10.01, 25.00, 24.99, 1.25, 1.00),
(25.01, 50.00, 39.99, 1.50, 1.00),
(50.01, 100.00, 59.99, 2.00, 1.00);

INSERT INTO parcels (tracking_number, sender_id, receiver_name, receiver_phone, receiver_address, receiver_city, receiver_zip, weight, dimensions, description, status, priority, estimated_delivery) VALUES
('CMS-20250001', 3, 'Alice Brown', '+1-555-4001', '10 Maple St', 'Boston', '02101', 2.50, '30x20x15', 'Electronics - Laptop', 'delivered', 'express', '2025-06-10'),
('CMS-20250002', 3, 'Charlie Green', '+1-555-4002', '20 Cedar Ave', 'Chicago', '60601', 0.75, '15x10x5', 'Documents', 'in_transit', 'standard', '2025-06-20'),
('CMS-20250003', 4, 'Diana White', '+1-555-4003', '30 Birch Rd', 'Philadelphia', '19101', 5.00, '40x30x20', 'Clothing Package', 'out_for_delivery', 'standard', '2025-06-18'),
('CMS-20250004', 4, 'Edward Black', '+1-555-4004', '40 Walnut Blvd', 'Newark', '07101', 12.30, '60x40x30', 'Home Appliance', 'pending', 'overnight', '2025-06-16'),
('CMS-20250005', 5, 'Fiona Red', '+1-555-4005', '50 Spruce Ln', 'New York', '10001', 1.20, '20x15x10', 'Books', 'picked_up', 'standard', '2025-06-22'),
('CMS-20250006', 5, 'George Blue', '+1-555-4006', '60 Ash Ct', 'Boston', '02102', 8.75, '50x35x25', 'Fragile - Glassware', 'in_transit', 'express', '2025-06-17'),
('CMS-20250007', 3, 'Hannah Gold', '+1-555-4007', '70 Willow Way', 'Chicago', '60602', 3.40, '35x25x15', 'Gift Package', 'delivered', 'standard', '2025-06-08'),
('CMS-20250008', 4, 'Ivan Silver', '+1-555-4008', '80 Poplar Dr', 'Philadelphia', '19102', 15.00, '70x50x40', 'Furniture Parts', 'cancelled', 'standard', '2025-06-25'),
('CMS-20250009', 5, 'Julia Copper', '+1-555-4009', '90 Hickory Pl', 'New York', '10002', 0.50, '10x8x5', 'Jewelry', 'pending', 'overnight', '2025-06-16'),
('CMS-20250010', 3, 'Kevin Bronze', '+1-555-4010', '100 Chestnut Sq', 'Newark', '07102', 6.80, '45x30x20', 'Sports Equipment', 'in_transit', 'express', '2025-06-19');

UPDATE parcels SET actual_delivery = '2025-06-09 14:30:00' WHERE tracking_number = 'CMS-20250001';
UPDATE parcels SET actual_delivery = '2025-06-07 11:15:00' WHERE tracking_number = 'CMS-20250007';

INSERT INTO assignments (parcel_id, courier_id, assigned_at, picked_up_at, delivered_at, status, notes) VALUES
(1, 1, '2025-06-08 09:00:00', '2025-06-08 10:00:00', '2025-06-09 14:30:00', 'completed', 'Delivered to front door'),
(2, 2, '2025-06-15 08:30:00', '2025-06-15 09:15:00', NULL, 'in_progress', 'In transit via North Branch'),
(3, 1, '2025-06-16 07:00:00', '2025-06-16 08:00:00', NULL, 'in_progress', 'Out for delivery'),
(5, 3, '2025-06-16 10:00:00', '2025-06-16 11:00:00', NULL, 'in_progress', 'Picked up from sender'),
(6, 2, '2025-06-15 14:00:00', '2025-06-15 15:00:00', NULL, 'in_progress', 'Express delivery in progress'),
(7, 1, '2025-06-06 09:00:00', '2025-06-06 10:30:00', '2025-06-07 11:15:00', 'completed', 'Delivered successfully'),
(10, 3, '2025-06-17 08:00:00', NULL, NULL, 'assigned', 'Awaiting pickup');

INSERT INTO tracking_history (parcel_id, status, location, description, timestamp) VALUES
(1, 'pending', 'Springfield', 'Parcel registered', '2025-06-07 16:00:00'),
(1, 'picked_up', 'Springfield', 'Picked up by courier', '2025-06-08 10:00:00'),
(1, 'in_transit', 'Main Hub, New York', 'Arrived at sorting facility', '2025-06-08 18:00:00'),
(1, 'in_transit', 'North Branch, Boston', 'Arrived at destination branch', '2025-06-09 08:00:00'),
(1, 'out_for_delivery', 'Boston', 'Out for delivery', '2025-06-09 12:00:00'),
(1, 'delivered', '10 Maple St, Boston', 'Delivered to recipient', '2025-06-09 14:30:00'),
(2, 'pending', 'Springfield', 'Parcel registered', '2025-06-14 10:00:00'),
(2, 'picked_up', 'Springfield', 'Picked up by courier', '2025-06-15 09:15:00'),
(2, 'in_transit', 'Main Hub, New York', 'Arrived at sorting facility', '2025-06-15 16:00:00'),
(3, 'pending', 'Shelbyville', 'Parcel registered', '2025-06-15 09:00:00'),
(3, 'picked_up', 'Shelbyville', 'Picked up by courier', '2025-06-16 08:00:00'),
(3, 'in_transit', 'Main Hub, New York', 'Processing at hub', '2025-06-16 14:00:00'),
(3, 'out_for_delivery', 'Philadelphia', 'Out for delivery', '2025-06-17 09:00:00'),
(5, 'pending', 'Capital City', 'Parcel registered', '2025-06-16 08:00:00'),
(5, 'picked_up', 'Capital City', 'Picked up by courier', '2025-06-16 11:00:00'),
(6, 'pending', 'Capital City', 'Parcel registered', '2025-06-14 14:00:00'),
(6, 'picked_up', 'Capital City', 'Picked up by courier', '2025-06-15 15:00:00'),
(6, 'in_transit', 'Main Hub, New York', 'Express processing', '2025-06-15 22:00:00'),
(7, 'pending', 'Springfield', 'Parcel registered', '2025-06-05 11:00:00'),
(7, 'picked_up', 'Springfield', 'Picked up by courier', '2025-06-06 10:30:00'),
(7, 'in_transit', 'Main Hub, New York', 'Arrived at sorting facility', '2025-06-06 18:00:00'),
(7, 'in_transit', 'West Branch, Chicago', 'Arrived at destination branch', '2025-06-07 06:00:00'),
(7, 'out_for_delivery', 'Chicago', 'Out for delivery', '2025-06-07 09:00:00'),
(7, 'delivered', '70 Willow Way, Chicago', 'Delivered to recipient', '2025-06-07 11:15:00'),
(10, 'pending', 'Springfield', 'Parcel registered', '2025-06-16 15:00:00');

INSERT INTO payments (parcel_id, amount, payment_method, payment_status, transaction_id, paid_at) VALUES
(1, 19.98, 'card', 'completed', 'TXN-2025-0001', '2025-06-07 16:05:00'),
(2, 5.99, 'online', 'completed', 'TXN-2025-0002', '2025-06-14 10:05:00'),
(3, 9.99, 'cash', 'completed', NULL, '2025-06-15 09:05:00'),
(4, 62.48, 'card', 'pending', NULL, NULL),
(5, 5.99, 'online', 'completed', 'TXN-2025-0005', '2025-06-16 08:05:00'),
(6, 29.98, 'card', 'completed', 'TXN-2025-0006', '2025-06-14 14:05:00'),
(7, 9.99, 'cash', 'completed', NULL, '2025-06-05 11:05:00'),
(8, 24.99, 'online', 'refunded', 'TXN-2025-0008', '2025-06-15 10:00:00'),
(9, 11.98, 'card', 'pending', NULL, NULL),
(10, 29.98, 'online', 'completed', 'TXN-2025-0010', '2025-06-16 15:05:00');
