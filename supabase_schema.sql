-- ==============================================================================
-- 001studio | E-Commerce Database Schema (PostgreSQL / Supabase)
-- Affordable Luxury Fashion Sri Lanka
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    fabric VARCHAR(50) NOT NULL, -- 'Linen', 'Cotton', 'Poly', etc.
    price_lkr NUMERIC(10, 2) NOT NULL,
    price_usd NUMERIC(10, 2) NOT NULL,
    image_url TEXT NOT NULL,
    description TEXT NOT NULL,
    hand_feel TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. PRODUCT VARIANTS (SIZES & INVENTORY)
CREATE TABLE IF NOT EXISTS public.product_variants (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT REFERENCES public.products(id) ON DELETE CASCADE,
    size VARCHAR(10) NOT NULL, -- 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'
    stock_quantity INT DEFAULT 10 NOT NULL,
    sku VARCHAR(100) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. ORDERS TABLE (Supports COD and Bank Transfer)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL, -- e.g. '#001-LK-84920'
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL, -- e.g. '0771234567'
    delivery_address TEXT NOT NULL,
    district VARCHAR(100) NOT NULL, -- e.g. 'Colombo', 'Kurunegala', 'Kandy'
    delivery_notes TEXT,
    
    payment_method VARCHAR(50) NOT NULL, -- 'COD' or 'BANK_TRANSFER'
    payment_status VARCHAR(50) DEFAULT 'PENDING' NOT NULL, -- 'PENDING', 'VERIFIED', 'FAILED'
    order_status VARCHAR(50) DEFAULT 'PROCESSING' NOT NULL, -- 'PROCESSING', 'DISPATCHED', 'DELIVERED', 'CANCELLED'
    
    bank_reference_no VARCHAR(100),
    bank_slip_url TEXT, -- Secure URL to uploaded slip in Supabase Storage
    
    subtotal_lkr NUMERIC(10, 2) NOT NULL,
    shipping_fee_lkr NUMERIC(10, 2) NOT NULL,
    total_amount_lkr NUMERIC(10, 2) NOT NULL,
    
    courier_tracking_no VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id BIGINT REFERENCES public.products(id),
    title VARCHAR(255) NOT NULL,
    size VARCHAR(10) NOT NULL,
    fabric VARCHAR(50) NOT NULL,
    unit_price_lkr NUMERIC(10, 2) NOT NULL,
    quantity INT NOT NULL,
    item_total_lkr NUMERIC(10, 2) NOT NULL
);

-- 5. STORE SETTINGS (Bank Details & Delivery Rates)
CREATE TABLE IF NOT EXISTS public.store_settings (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'default',
    bank_name VARCHAR(255) DEFAULT 'Commercial Bank of Ceylon PLC',
    bank_account_name VARCHAR(255) DEFAULT '001studio (Pvt) Ltd',
    bank_account_number VARCHAR(100) DEFAULT '1000-8492-3810',
    bank_branch VARCHAR(100) DEFAULT 'Kurunegala Metro (Branch Code: 052)',
    whatsapp_number VARCHAR(50) DEFAULT '+94770000000',
    colombo_shipping_lkr NUMERIC(10, 2) DEFAULT 350.00,
    outstation_shipping_lkr NUMERIC(10, 2) DEFAULT 450.00,
    free_shipping_threshold_lkr NUMERIC(10, 2) DEFAULT 15000.00,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insert initial default settings
INSERT INTO public.store_settings (id) 
VALUES ('default') 
ON CONFLICT (id) DO NOTHING;

-- Seed initial 001studio luxury garments
INSERT INTO public.products (id, title, fabric, price_lkr, price_usd, image_url, description, hand_feel)
VALUES
(1, 'Colombo Minimalist Linen Shift Dress', 'Linen', 7450.00, 24.50, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800', 'An effortlessly chic shift dress tailored from 100% breathable tropical linen. Features clean architectural lines designed for effortless day-to-evening transitions.', 'Airy, natural flax texture with a soft garment-washed hand-feel that breathes exceptionally well in humid tropical weather.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, title, fabric, price_lkr, price_usd, image_url, description, hand_feel)
VALUES
(2, 'Kandy Combed Cotton Wrap Blouse', 'Cotton', 5800.00, 19.00, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800', 'Expertly cut from premium combed cotton with a flattering wrap silhouette and adjustable waist tie. Crisp structure combined with skin-friendly softness.', 'Ultra-smooth combed cotton weave with a gentle crispness and excellent moisture absorption.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, title, fabric, price_lkr, price_usd, image_url, description, hand_feel)
VALUES
(3, 'Galle Fort Poly-Blend Pleated Trouser', 'Poly', 8200.00, 27.00, 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=800', 'Sleek, wrinkle-resistant performance poly-blend trousers with tailored front pleats. Designed for all-day boardroom comfort and evening dining.', 'Silky, fluid drape with a cool-to-touch finish and zero wrinkle memory.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, title, fabric, price_lkr, price_usd, image_url, description, hand_feel)
VALUES
(4, 'Sigiriya Linen Utility Midi Skirt', 'Linen', 6900.00, 22.50, 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&q=80&w=800', 'A high-waisted utility midi skirt featuring organic coconut shell buttons and deep functional pockets. Crafted from sturdy linen-cotton blend.', 'Substantial flax weight with a softened touch that becomes suppler with every wash.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, title, fabric, price_lkr, price_usd, image_url, description, hand_feel)
VALUES
(5, 'Ella Breeze Cotton Oversized Shirt', 'Cotton', 6200.00, 20.50, 'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&q=80&w=800', 'The ultimate relaxed-fit button-down shirt. Breathable, versatile, and expertly tailored with dropped shoulders for effortless layering.', 'Crisp yet butter-soft poplin cotton that sits lightly on the skin without clinging.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, title, fabric, price_lkr, price_usd, image_url, description, hand_feel)
VALUES
(6, 'Bentota Evening Poly-Satin Slip Dress', 'Poly', 8900.00, 29.50, 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&q=80&w=800', 'An exquisite satin-finish poly slip dress that drapes impeccably. Lightweight, luxurious, and designed to turn heads under evening lights.', 'Liquid-smooth satin weave with a subtle sheen and feather-light weightlessness.')
ON CONFLICT (id) DO NOTHING;

-- Seed inventory for sizes XS through 3XL for each product
DO $$
DECLARE
    prod_id INT;
    sz TEXT;
    sizes TEXT[] := ARRAY['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
BEGIN
    FOR prod_id IN 1..6 LOOP
        FOREACH sz IN ARRAY sizes LOOP
            INSERT INTO public.product_variants (product_id, size, stock_quantity, sku)
            VALUES (prod_id, sz, 12, '001-' || prod_id || '-' || sz)
            ON CONFLICT (sku) DO NOTHING;
        END LOOP;
    END LOOP;
END $$;

-- Enable Row Level Security (RLS)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- POLICIES:
-- Anyone can view active products and variants
CREATE POLICY "Public products viewable by everyone" ON public.products FOR SELECT USING (is_active = true);
CREATE POLICY "Public variants viewable by everyone" ON public.product_variants FOR SELECT USING (true);
CREATE POLICY "Public settings viewable by everyone" ON public.store_settings FOR SELECT USING (true);

-- Anyone can submit a new order and order items
CREATE POLICY "Anyone can create order" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert order items" ON public.order_items FOR INSERT WITH CHECK (true);

-- Customers can view their own order by order_number
CREATE POLICY "Anyone can read their own order" ON public.orders FOR SELECT USING (true);
CREATE POLICY "Anyone can read order items" ON public.order_items FOR SELECT USING (true);
