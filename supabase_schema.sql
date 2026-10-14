-- ==============================================================================
-- 001studio | E-Commerce & Product Showcase Database Schema (PostgreSQL / Supabase)
-- Tailored for Netlify Static Showcase with WhatsApp Orders & Visual CRUD
-- ==============================================================================

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. PRODUCTS TABLE (Self-contained with sizes, pricing, and visual assets)
CREATE TABLE IF NOT EXISTS public.products (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    fabric VARCHAR(50) NOT NULL DEFAULT 'Linen', -- 'Linen', 'Cotton', 'Poly', 'Silk', etc.
    price_lkr NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    price_usd NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    image_url TEXT NOT NULL,
    description TEXT DEFAULT 'Handcrafted by women artisans in Sri Lanka.',
    hand_feel TEXT DEFAULT 'Breathable, lightweight tropical drape.',
    sizes JSONB DEFAULT '["XS", "S", "M", "L", "XL", "2XL", "3XL"]'::jsonb,
    inventory JSONB DEFAULT '{"XS": 10, "S": 15, "M": 20, "L": 18, "XL": 12, "2XL": 8, "3XL": 5}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. STORE SETTINGS TABLE (WhatsApp Phone & Brand Configuration)
CREATE TABLE IF NOT EXISTS public.store_settings (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'default',
    brand_name VARCHAR(255) DEFAULT '001studio',
    whatsapp_number VARCHAR(50) DEFAULT '94770000000',
    concierge_email VARCHAR(255) DEFAULT 'concierge@001studio.lk',
    bank_name VARCHAR(255) DEFAULT 'Commercial Bank of Ceylon PLC',
    bank_account_name VARCHAR(255) DEFAULT '001studio (Pvt) Ltd',
    bank_account_number VARCHAR(100) DEFAULT '1000-8492-3810',
    bank_branch VARCHAR(100) DEFAULT 'City Branch (Branch Code: 001)',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insert initial default settings
INSERT INTO public.store_settings (id, brand_name, whatsapp_number) 
VALUES ('default', '001studio', '94770000000') 
ON CONFLICT (id) DO NOTHING;

-- 4. SEED INITIAL LUXURY PRODUCTS (If table is empty)
INSERT INTO public.products (id, title, fabric, price_lkr, price_usd, image_url, description, hand_feel, sizes, inventory)
VALUES
(
    1, 
    'Colombo Minimalist Linen Shift Dress', 
    'Linen', 
    7450.00, 
    24.50, 
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800', 
    'An effortlessly chic shift dress tailored from 100% breathable tropical linen. Features clean architectural lines designed for effortless day-to-evening transitions.', 
    'Airy, natural flax texture with a soft garment-washed hand-feel that breathes exceptionally well in humid tropical weather.',
    '["XS", "S", "M", "L", "XL", "2XL", "3XL"]'::jsonb,
    '{"XS": 10, "S": 15, "M": 20, "L": 18, "XL": 12, "2XL": 8, "3XL": 5}'::jsonb
),
(
    2, 
    'Kandy Combed Cotton Wrap Blouse', 
    'Cotton', 
    5800.00, 
    19.00, 
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800', 
    'Expertly cut from premium combed cotton with a flattering wrap silhouette and adjustable waist tie. Crisp structure combined with skin-friendly softness.', 
    'Ultra-smooth combed cotton weave with a gentle crispness and excellent moisture absorption.',
    '["XS", "S", "M", "L", "XL", "2XL", "3XL"]'::jsonb,
    '{"XS": 12, "S": 18, "M": 22, "L": 14, "XL": 10, "2XL": 6, "3XL": 4}'::jsonb
),
(
    3, 
    'Galle Fort Poly-Blend Pleated Trouser', 
    'Poly', 
    8200.00, 
    27.00, 
    'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=800', 
    'Sleek, wrinkle-resistant performance poly-blend trousers with tailored front pleats. Designed for all-day boardroom comfort and evening dining.', 
    'Silky, fluid drape with a cool-to-touch finish and zero wrinkle memory.',
    '["XS", "S", "M", "L", "XL", "2XL", "3XL"]'::jsonb,
    '{"XS": 8, "S": 14, "M": 16, "L": 15, "XL": 8, "2XL": 5, "3XL": 3}'::jsonb
),
(
    4, 
    'Sigiriya Linen Utility Midi Skirt', 
    'Linen', 
    6900.00, 
    22.50, 
    'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&q=80&w=800', 
    'A high-waisted utility midi skirt featuring organic coconut shell buttons and deep functional pockets. Crafted from sturdy linen-cotton blend.', 
    'Substantial flax weight with a softened touch that becomes suppler with every wash.',
    '["XS", "S", "M", "L", "XL", "2XL", "3XL"]'::jsonb,
    '{"XS": 10, "S": 12, "M": 15, "L": 12, "XL": 9, "2XL": 4, "3XL": 2}'::jsonb
),
(
    5, 
    'Ella Breeze Cotton Oversized Shirt', 
    'Cotton', 
    6200.00, 
    20.50, 
    'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&q=80&w=800', 
    'The ultimate relaxed-fit button-down shirt. Breathable, versatile, and expertly tailored with dropped shoulders for effortless layering.', 
    'Crisp yet butter-soft poplin cotton that sits lightly on the skin without clinging.',
    '["XS", "S", "M", "L", "XL", "2XL", "3XL"]'::jsonb,
    '{"XS": 15, "S": 20, "M": 25, "L": 20, "XL": 14, "2XL": 7, "3XL": 5}'::jsonb
),
(
    6, 
    'Bentota Evening Poly-Satin Slip Dress', 
    'Poly', 
    8900.00, 
    29.50, 
    'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&q=80&w=800', 
    'An exquisite satin-finish poly slip dress that drapes impeccably. Lightweight, luxurious, and designed to turn heads under evening lights.', 
    'Liquid-smooth satin weave with a subtle sheen and feather-light weightlessness.',
    '["XS", "S", "M", "L", "XL", "2XL", "3XL"]'::jsonb,
    '{"XS": 6, "S": 10, "M": 12, "L": 10, "XL": 6, "2XL": 3, "3XL": 2}'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    fabric = EXCLUDED.fabric,
    price_lkr = EXCLUDED.price_lkr,
    price_usd = EXCLUDED.price_usd,
    image_url = EXCLUDED.image_url,
    description = EXCLUDED.description,
    hand_feel = EXCLUDED.hand_feel,
    sizes = EXCLUDED.sizes,
    inventory = EXCLUDED.inventory;

-- Adjust sequence to continue after seeded IDs
SELECT setval('public.products_id_seq', (SELECT MAX(id) FROM public.products));

-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- Enable RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Allow public / anon to read active products
DROP POLICY IF EXISTS "Public can view products" ON public.products;
CREATE POLICY "Public can view products" ON public.products 
    FOR SELECT USING (is_active = true);

-- Allow public / anon to insert products (Visual Admin portal)
DROP POLICY IF EXISTS "Public can insert products" ON public.products;
CREATE POLICY "Public can insert products" ON public.products 
    FOR INSERT WITH CHECK (true);

-- Allow public / anon to update products (Visual Admin portal)
DROP POLICY IF EXISTS "Public can update products" ON public.products;
CREATE POLICY "Public can update products" ON public.products 
    FOR UPDATE USING (true);

-- Allow public / anon to delete products (Visual Admin portal)
DROP POLICY IF EXISTS "Public can delete products" ON public.products;
CREATE POLICY "Public can delete products" ON public.products 
    FOR DELETE USING (true);

-- Store Settings Policies
DROP POLICY IF EXISTS "Public can view settings" ON public.store_settings;
CREATE POLICY "Public can view settings" ON public.store_settings 
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can update settings" ON public.store_settings;
CREATE POLICY "Public can update settings" ON public.store_settings 
    FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Public can insert settings" ON public.store_settings;
CREATE POLICY "Public can insert settings" ON public.store_settings 
    FOR INSERT WITH CHECK (true);
