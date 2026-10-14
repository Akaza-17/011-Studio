/**
 * 001studio | Data Layer & State Store
 * Manages Products, Cart, Settings, and Supabase Cloud Sync.
 * Supports instant LocalStorage mode with seamless real-time Supabase Cloud synchronization.
 */

window.StudioStore = (function () {
    const CART_KEY = '001_cart';
    const ORDERS_KEY = '001_orders';
    const PRODUCTS_KEY = '001_products';
    const SETTINGS_KEY = '001_settings';

    // Default garments in case storage is clean
    const defaultProducts = [
        {
            id: 1,
            title: "Colombo Minimalist Linen Shift Dress",
            fabric: "Linen",
            priceLKR: 7450,
            priceUSD: 24.50,
            image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800",
            description: "An effortlessly chic shift dress tailored from 100% breathable tropical linen. Features clean architectural lines designed for effortless day-to-evening transitions.",
            handFeel: "Airy, natural flax texture with a soft garment-washed hand-feel that breathes exceptionally well in humid tropical weather.",
            sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: { XS: 10, S: 15, M: 20, L: 18, XL: 12, "2XL": 8, "3XL": 5 }
        },
        {
            id: 2,
            title: "Kandy Combed Cotton Wrap Blouse",
            fabric: "Cotton",
            priceLKR: 5800,
            priceUSD: 19.00,
            image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800",
            description: "Expertly cut from premium combed cotton with a flattering wrap silhouette and adjustable waist tie. Crisp structure combined with skin-friendly softness.",
            handFeel: "Ultra-smooth combed cotton weave with a gentle crispness and excellent moisture absorption.",
            sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: { XS: 12, S: 18, M: 22, L: 14, XL: 10, "2XL": 6, "3XL": 4 }
        },
        {
            id: 3,
            title: "Galle Fort Poly-Blend Pleated Trouser",
            fabric: "Poly",
            priceLKR: 8200,
            priceUSD: 27.00,
            image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=800",
            description: "Sleek, wrinkle-resistant performance poly-blend trousers with tailored front pleats. Designed for all-day boardroom comfort and evening dining.",
            handFeel: "Silky, fluid drape with a cool-to-touch finish and zero wrinkle memory.",
            sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: { XS: 8, S: 14, M: 16, L: 15, XL: 8, "2XL": 5, "3XL": 3 }
        },
        {
            id: 4,
            title: "Sigiriya Linen Utility Midi Skirt",
            fabric: "Linen",
            priceLKR: 6900,
            priceUSD: 22.50,
            image: "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&q=80&w=800",
            description: "A high-waisted utility midi skirt featuring organic coconut shell buttons and deep functional pockets. Crafted from sturdy linen-cotton blend.",
            handFeel: "Substantial flax weight with a softened touch that becomes suppler with every wash.",
            sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: { XS: 10, S: 12, M: 15, L: 12, XL: 9, "2XL": 4, "3XL": 2 }
        },
        {
            id: 5,
            title: "Ella Breeze Cotton Oversized Shirt",
            fabric: "Cotton",
            priceLKR: 6200,
            priceUSD: 20.50,
            image: "https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&q=80&w=800",
            description: "The ultimate relaxed-fit button-down shirt. Breathable, versatile, and expertly tailored with dropped shoulders for effortless layering.",
            handFeel: "Crisp yet butter-soft poplin cotton that sits lightly on the skin without clinging.",
            sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: { XS: 15, S: 20, M: 25, L: 20, XL: 14, "2XL": 7, "3XL": 5 }
        },
        {
            id: 6,
            title: "Bentota Evening Poly-Satin Slip Dress",
            fabric: "Poly",
            priceLKR: 8900,
            priceUSD: 29.50,
            image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&q=80&w=800",
            description: "An exquisite satin-finish poly slip dress that drapes impeccably. Lightweight, luxurious, and designed to turn heads under evening lights.",
            handFeel: "Liquid-smooth satin weave with a subtle sheen and feather-light weightlessness.",
            sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: { XS: 6, S: 10, M: 12, L: 10, XL: 6, "2XL": 3, "3XL": 2 }
        }
    ];

    // Supabase Client Management
    let supabaseClient = null;
    let currentSupabaseUrl = null;

    function getSupabaseClient() {
        const settings = getSettings();
        const url = settings.supabaseUrl || window.STUDIO_CONFIG?.supabase?.url;
        const key = settings.supabaseAnonKey || window.STUDIO_CONFIG?.supabase?.anonKey;

        if (url && key && window.supabase) {
            try {
                if (!supabaseClient || currentSupabaseUrl !== url) {
                    supabaseClient = window.supabase.createClient(url.trim(), key.trim());
                    currentSupabaseUrl = url;
                }
                return supabaseClient;
            } catch (err) {
                console.warn("[StudioStore] Supabase initialization failed:", err);
            }
        }
        return null;
    }

    function isCloudConnected() {
        const settings = getSettings();
        const url = settings.supabaseUrl || window.STUDIO_CONFIG?.supabase?.url;
        const key = settings.supabaseAnonKey || window.STUDIO_CONFIG?.supabase?.anonKey;
        return Boolean(url && key && url.includes('supabase.co'));
    }

    // Map row between Supabase PostgreSQL and Frontend Model
    function mapFromSupabase(row) {
        return {
            id: typeof row.id === 'string' && !isNaN(row.id) ? parseInt(row.id, 10) : row.id,
            title: row.title || "Untitled Garment",
            fabric: row.fabric || "Linen",
            priceLKR: parseFloat(row.price_lkr) || 0,
            priceUSD: parseFloat(row.price_usd) || parseFloat(((row.price_lkr || 0) / 300).toFixed(2)),
            image: row.image_url || row.image || "https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio",
            description: row.description || "Handcrafted by women artisans in Sri Lanka.",
            handFeel: row.hand_feel || "Breathable, lightweight tropical drape.",
            sizes: Array.isArray(row.sizes) ? row.sizes : ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: row.inventory && typeof row.inventory === 'object' ? row.inventory : { XS: 10, S: 10, M: 10, L: 10, XL: 10, "2XL": 5, "3XL": 5 }
        };
    }

    function mapToSupabase(product) {
        return {
            title: product.title,
            fabric: product.fabric || 'Linen',
            price_lkr: parseFloat(product.priceLKR) || 0,
            price_usd: parseFloat(product.priceUSD) || parseFloat(((product.priceLKR || 0) / 300).toFixed(2)),
            image_url: product.image,
            description: product.description || '',
            hand_feel: product.handFeel || '',
            sizes: product.sizes || ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: product.inventory || { XS: 10, S: 10, M: 10, L: 10, XL: 10, "2XL": 5, "3XL": 5 },
            is_active: true,
            updated_at: new Date().toISOString()
        };
    }

    // Initialize Products from LocalStorage (Syncs with Cloud in background)
    function initProducts() {
        const stored = localStorage.getItem(PRODUCTS_KEY);
        let products = defaultProducts;
        if (stored) {
            try {
                products = JSON.parse(stored);
            } catch (e) {
                products = defaultProducts;
            }
        } else {
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(defaultProducts));
        }

        // Trigger background sync if Supabase is active
        setTimeout(() => {
            syncProductsFromCloud();
        }, 150);

        return products;
    }

    // Async Fetch from Supabase Cloud
    async function syncProductsFromCloud() {
        const client = getSupabaseClient();
        if (!client) return null;

        try {
            const { data, error } = await client
                .from('products')
                .select('*')
                .eq('is_active', true)
                .order('id', { ascending: true });

            if (error) {
                console.warn("[StudioStore] Cloud fetch error:", error.message);
                return null;
            }

            if (data && data.length > 0) {
                const mapped = data.map(mapFromSupabase);
                localStorage.setItem(PRODUCTS_KEY, JSON.stringify(mapped));
                // Notify window that products updated from cloud
                window.dispatchEvent(new CustomEvent('studio:products-updated', { detail: mapped }));
                return mapped;
            }
        } catch (err) {
            console.warn("[StudioStore] Supabase sync error:", err);
        }
        return null;
    }

    // Test Supabase Connection
    async function testSupabaseConnection(url, anonKey) {
        if (!url || !anonKey || !window.supabase) {
            return { success: false, message: "Please provide both Supabase Project URL and Anon Public Key." };
        }
        try {
            const testClient = window.supabase.createClient(url.trim(), anonKey.trim());
            const { data, error } = await testClient.from('products').select('id').limit(1);
            if (error) {
                return { success: false, message: error.message };
            }
            return { success: true, message: "Connected to Supabase successfully!" };
        } catch (err) {
            return { success: false, message: err.message || "Failed to connect to Supabase." };
        }
    }

    // Initialize Settings
    function initSettings() {
        const stored = localStorage.getItem(SETTINGS_KEY);
        if (!stored) {
            const defaults = {
                whatsappNumber: window.STUDIO_CONFIG.whatsappNumber || "94770000000",
                supabaseUrl: window.STUDIO_CONFIG.supabase?.url || "",
                supabaseAnonKey: window.STUDIO_CONFIG.supabase?.anonKey || "",
                bankDetails: window.STUDIO_CONFIG.bankDetails || {},
                shipping: window.STUDIO_CONFIG.shipping || {}
            };
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaults));
            return defaults;
        }
        try {
            const parsed = JSON.parse(stored);
            if (!parsed.whatsappNumber && window.STUDIO_CONFIG.whatsappNumber) {
                parsed.whatsappNumber = window.STUDIO_CONFIG.whatsappNumber;
            }
            if (!parsed.supabaseUrl && window.STUDIO_CONFIG.supabase?.url) {
                parsed.supabaseUrl = window.STUDIO_CONFIG.supabase.url;
                parsed.supabaseAnonKey = window.STUDIO_CONFIG.supabase.anonKey;
            }
            return parsed;
        } catch (e) {
            return window.STUDIO_CONFIG;
        }
    }

    function getSettings() {
        return initSettings();
    }

    function saveSettings(newSettings) {
        const current = getSettings();
        const updated = { ...current, ...newSettings };
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));

        // Re-evaluate client if credentials updated
        if (newSettings.supabaseUrl || newSettings.supabaseAnonKey) {
            supabaseClient = null;
            getSupabaseClient();
            syncProductsFromCloud();
        }

        return updated;
    }

    // Product CRUD Operations (Both Local and Cloud Synchronous)
    async function createProduct(productData) {
        const products = initProducts();
        const maxId = products.reduce((max, p) => Math.max(max, typeof p.id === 'number' ? p.id : 0), 0);
        const newId = maxId + 1;

        const newProduct = {
            id: newId,
            title: productData.title || "Untitled Garment",
            fabric: productData.fabric || "Linen",
            priceLKR: parseFloat(productData.priceLKR) || 0,
            priceUSD: parseFloat(productData.priceUSD) || parseFloat(((productData.priceLKR || 0) / 300).toFixed(2)),
            image: productData.image || "https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio",
            description: productData.description || "Handcrafted by women artisans in Sri Lanka.",
            handFeel: productData.handFeel || "Breathable, lightweight tropical drape.",
            sizes: productData.sizes && productData.sizes.length > 0 ? productData.sizes : ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
            inventory: productData.inventory || { XS: 10, S: 10, M: 10, L: 10, XL: 10, "2XL": 5, "3XL": 5 },
            createdAt: new Date().toISOString()
        };

        products.unshift(newProduct);
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));

        // Sync with Cloud Database if connected
        const client = getSupabaseClient();
        if (client) {
            try {
                const row = mapToSupabase(newProduct);
                const { data, error } = await client.from('products').insert([row]).select();
                if (!error && data && data[0]) {
                    newProduct.id = data[0].id;
                    products[0] = mapFromSupabase(data[0]);
                    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
                }
            } catch (err) {
                console.error("[StudioStore] Supabase product insert error:", err);
            }
        }

        window.dispatchEvent(new CustomEvent('studio:products-updated', { detail: products }));
        return newProduct;
    }

    async function updateProduct(productId, productData) {
        const products = initProducts();
        const index = products.findIndex(p => p.id === productId);
        if (index === -1) return null;

        const current = products[index];
        const updated = {
            ...current,
            ...productData,
            id: current.id,
            priceLKR: parseFloat(productData.priceLKR !== undefined ? productData.priceLKR : current.priceLKR),
            priceUSD: parseFloat(productData.priceUSD !== undefined ? productData.priceUSD : current.priceUSD),
            updatedAt: new Date().toISOString()
        };

        products[index] = updated;
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));

        // Sync with Supabase
        const client = getSupabaseClient();
        if (client) {
            try {
                const row = mapToSupabase(updated);
                await client.from('products').update(row).eq('id', productId);
            } catch (err) {
                console.error("[StudioStore] Supabase product update error:", err);
            }
        }

        window.dispatchEvent(new CustomEvent('studio:products-updated', { detail: products }));
        return updated;
    }

    async function deleteProduct(productId) {
        let products = initProducts();
        const beforeCount = products.length;
        products = products.filter(p => p.id !== productId);
        if (products.length === beforeCount) return false;

        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));

        // Sync with Supabase
        const client = getSupabaseClient();
        if (client) {
            try {
                await client.from('products').delete().eq('id', productId);
            } catch (err) {
                console.error("[StudioStore] Supabase product delete error:", err);
            }
        }

        window.dispatchEvent(new CustomEvent('studio:products-updated', { detail: products }));
        return true;
    }

    function resetDefaultProducts() {
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(defaultProducts));
        window.dispatchEvent(new CustomEvent('studio:products-updated', { detail: defaultProducts }));
        return defaultProducts;
    }

    function updateProductPrice(productId, priceLKR, priceUSD) {
        return updateProduct(productId, { priceLKR, priceUSD });
    }

    function updateProductStock(productId, size, stock) {
        const products = initProducts();
        const product = products.find(p => p.id === productId);
        if (product) {
            if (!product.inventory) product.inventory = {};
            product.inventory[size] = parseInt(stock, 10);
            return updateProduct(productId, { inventory: product.inventory });
        }
        return null;
    }

    // WhatsApp Inquiry URL Builder
    function buildWhatsAppInquiryUrl(product, size = 'M') {
        const settings = getSettings();
        const rawPhone = settings.whatsappNumber || window.STUDIO_CONFIG?.whatsappNumber || "94770000000";
        const phone = rawPhone.replace(/[^0-9]/g, '');

        const currency = window.currentCurrency || 'LKR';
        const formattedPrice = window.formatPrice 
            ? window.formatPrice(product.priceLKR, product.priceUSD) 
            : (currency === 'LKR' ? `Rs. ${product.priceLKR.toLocaleString()}` : `$${product.priceUSD.toFixed(2)}`);

        const siteUrl = window.location.href.split('#')[0];

        const text = 
`Hello 001studio! ✨
I would like to inquire / purchase this garment:

👗 *Garment*: ${product.title}
🏷️ *Price*: ${formattedPrice}
📏 *Size*: ${size}
🧵 *Fabric*: ${product.fabric || 'Ethical Craft'}
🔗 *Website*: ${siteUrl}

Could you please confirm availability and guide me through the next steps? Thank you!`;

        return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    }

    function openWhatsAppForProduct(product, size = 'M') {
        const url = buildWhatsAppInquiryUrl(product, size);
        window.open(url, '_blank');
    }

    function openGeneralWhatsAppChat() {
        const settings = getSettings();
        const rawPhone = settings.whatsappNumber || window.STUDIO_CONFIG?.whatsappNumber || "94770000000";
        const phone = rawPhone.replace(/[^0-9]/g, '');
        const text = "Hello 001studio! I am browsing your online showcase and would like to ask a few questions.";
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
    }

    // 1-Click Store Backup & Restore
    function exportBackup() {
        return {
            version: "2.0",
            exportedAt: new Date().toISOString(),
            store: "001studio",
            products: initProducts(),
            settings: getSettings()
        };
    }

    function importBackup(backupData) {
        if (!backupData || typeof backupData !== 'object') {
            throw new Error("Invalid backup data format.");
        }
        if (Array.isArray(backupData.products)) {
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(backupData.products));
            window.dispatchEvent(new CustomEvent('studio:products-updated', { detail: backupData.products }));
        }
        if (backupData.settings && typeof backupData.settings === 'object') {
            saveSettings(backupData.settings);
        }
        return true;
    }

    // Backward compatible Cart operations
    function getCart() {
        try {
            return JSON.parse(localStorage.getItem(CART_KEY)) || [];
        } catch (e) {
            return [];
        }
    }

    function saveCart(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }

    function addToCart(product, size = 'M', quantity = 1) {
        const cart = getCart();
        const existing = cart.find(item => item.id === product.id && item.size === size);
        if (existing) {
            existing.quantity += quantity;
        } else {
            cart.push({
                id: product.id,
                title: product.title,
                fabric: product.fabric,
                priceLKR: product.priceLKR,
                priceUSD: product.priceUSD,
                image: product.image,
                size: size,
                quantity: quantity
            });
        }
        saveCart(cart);
        return cart;
    }

    function updateCartItemQuantity(index, quantity) {
        const cart = getCart();
        if (index >= 0 && index < cart.length) {
            if (quantity <= 0) {
                cart.splice(index, 1);
            } else {
                cart[index].quantity = quantity;
            }
            saveCart(cart);
        }
        return cart;
    }

    function removeCartItem(index) {
        const cart = getCart();
        if (index >= 0 && index < cart.length) {
            cart.splice(index, 1);
            saveCart(cart);
        }
        return cart;
    }

    function clearCart() {
        localStorage.removeItem(CART_KEY);
        return [];
    }

    function getOrders() {
        try {
            return JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
        } catch (e) {
            return [];
        }
    }

    function saveOrders(orders) {
        localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    }

    return {
        getProducts: initProducts,
        syncProductsFromCloud,
        isCloudConnected,
        testSupabaseConnection,
        createProduct,
        updateProduct,
        deleteProduct,
        resetDefaultProducts,
        updateProductPrice,
        updateProductStock,
        getSettings,
        saveSettings,
        buildWhatsAppInquiryUrl,
        openWhatsAppForProduct,
        openGeneralWhatsAppChat,
        exportBackup,
        importBackup,
        getCart,
        addToCart,
        updateCartItemQuantity,
        removeCartItem,
        clearCart,
        getOrders
    };
})();
