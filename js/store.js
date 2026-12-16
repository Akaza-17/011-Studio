/**
 * 001studio | Data Layer & State Store
 * Static-first catalog (data/products.json) + PHP 8 / MySQL API integration.
 */

window.StudioStore = (function () {
    const CART_KEY = '001_cart';
    const PRODUCTS_KEY = '001_products_cache';
    const SETTINGS_KEY = '001_settings';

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

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    async function apiFetch(url, options = {}) {
        const res = await fetch(url, {
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                ...(options.headers || {})
            },
            ...options
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const err = new Error(data.error || `Request failed (${res.status})`);
            err.status = res.status;
            err.data = data;
            throw err;
        }
        return data;
    }

    function getProducts() {
        try {
            const cached = JSON.parse(localStorage.getItem(PRODUCTS_KEY));
            if (Array.isArray(cached) && cached.length > 0) {
                return cached;
            }
        } catch (e) { /* ignore */ }
        return defaultProducts;
    }

    async function syncProductsFromServer() {
        try {
            let data = null;
            try {
                const res = await fetch('data/products.json', { cache: 'no-cache' });
                if (res.ok) {
                    data = await res.json();
                }
            } catch (e) { /* fallback to PHP */ }

            if (!data || !Array.isArray(data.products)) {
                data = await apiFetch('api/products.php', { method: 'GET' });
            }

            if (data && Array.isArray(data.products) && data.products.length > 0) {
                localStorage.setItem(PRODUCTS_KEY, JSON.stringify(data.products));
                window.dispatchEvent(new CustomEvent('studio:products-updated', { detail: data.products }));
                return data.products;
            }
        } catch (err) {
            console.warn('[StudioStore] Using cached/default catalog:', err.message);
        }
        return getProducts();
    }

    function getSettings() {
        const cfg = window.STUDIO_CONFIG || {};
        const defaults = {
            brandName: cfg.brandName || '001studio',
            whatsappNumber: cfg.whatsappNumber || '94770000000',
            conciergeEmail: cfg.conciergeEmail || 'concierge@001studio.lk',
            bankDetails: cfg.bankDetails || {},
            shipping: cfg.shipping || {
                westernProvinceRate: 350,
                localRate: 350,
                outstationRate: 450,
                freeShippingThreshold: 15000
            }
        };
        try {
            const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
            if (saved && typeof saved === 'object') {
                return {
                    ...defaults,
                    ...saved,
                    bankDetails: { ...defaults.bankDetails, ...(saved.bankDetails || {}) },
                    shipping: { ...defaults.shipping, ...(saved.shipping || {}) }
                };
            }
        } catch (e) { /* ignore */ }
        return defaults;
    }

    async function syncSettingsFromServer() {
        try {
            const data = await apiFetch('api/settings.php', { method: 'GET' });
            if (data && data.settings) {
                localStorage.setItem(SETTINGS_KEY, JSON.stringify(data.settings));
                window.dispatchEvent(new CustomEvent('studio:settings-updated', { detail: data.settings }));
                return data.settings;
            }
        } catch (e) { /* fallback to defaults */ }
        return getSettings();
    }

    // WhatsApp Concierge Helpers
    function buildWhatsAppInquiryUrl(product, size = 'M') {
        const settings = getSettings();
        const waNum = (settings.whatsappNumber || '94770000000').replace(/[^0-9]/g, '');
        const siteUrl = window.location.origin;
        const msg = `Hello 001studio! ✨\nI would like to inquire / purchase this garment:\n\n👗 *Garment*: ${product.title}\n🏷️ *Price*: Rs. ${Number(product.priceLKR).toLocaleString()}\n📏 *Size*: ${size}\n🧵 *Fabric*: ${product.fabric}\n🔗 *Website*: ${siteUrl}\n\nCould you please confirm availability and guide me through the next steps? Thank you!`;
        return `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`;
    }

    function openWhatsAppForProduct(product, size = 'M') {
        window.open(buildWhatsAppInquiryUrl(product, size), '_blank', 'noopener');
    }

    function openGeneralWhatsAppChat() {
        const settings = getSettings();
        const waNum = (settings.whatsappNumber || '94770000000').replace(/[^0-9]/g, '');
        const msg = 'Hello 001studio! ✨ I would like to inquire about your collection.';
        window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    // Shopping Bag (localStorage)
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
        const existing = cart.find(item => Number(item.id) === Number(product.id) && item.size === size);
        if (existing) {
            existing.quantity = Math.min(10, existing.quantity + quantity);
        } else {
            cart.push({
                id: Number(product.id),
                title: product.title,
                fabric: product.fabric,
                priceLKR: Number(product.priceLKR),
                priceUSD: Number(product.priceUSD),
                image: product.image,
                size: size,
                quantity: Math.min(10, Math.max(1, quantity))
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
                cart[index].quantity = Math.min(10, quantity);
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

    // Admin API Methods
    const adminApi = {
        checkSession: () => apiFetch('api/admin/login.php', { method: 'GET' }),
        login: (email, password) => apiFetch('api/admin/login.php', {
            method: 'POST',
            body: JSON.stringify({ action: 'login', email, password })
        }),
        logout: () => apiFetch('api/admin/login.php', {
            method: 'POST',
            body: JSON.stringify({ action: 'logout' })
        }),
        getProducts: () => apiFetch('api/admin/products.php', { method: 'GET' }),
        createProduct: (product) => apiFetch('api/admin/products.php', {
            method: 'POST',
            body: JSON.stringify(product)
        }),
        updateProduct: (product) => apiFetch('api/admin/products.php', {
            method: 'PUT',
            body: JSON.stringify(product)
        }),
        deleteProduct: (id) => apiFetch(`api/admin/products.php?id=${encodeURIComponent(id)}`, {
            method: 'DELETE'
        }),
        getOrders: (status = 'ALL') => apiFetch(`api/admin/orders.php?status=${encodeURIComponent(status)}`, {
            method: 'GET'
        }),
        updateOrderStatus: (orderId, status) => apiFetch('api/admin/orders.php', {
            method: 'PATCH',
            body: JSON.stringify({ orderId, status })
        }),
        getSettings: () => apiFetch('api/admin/settings.php', { method: 'GET' }),
        saveSettings: (settings) => apiFetch('api/admin/settings.php', {
            method: 'POST',
            body: JSON.stringify(settings)
        })
    };

    // Kick off non-blocking catalog & settings refresh
    if (typeof window !== 'undefined') {
        setTimeout(() => {
            syncProductsFromServer();
            syncSettingsFromServer();
        }, 0);
    }

    return {
        escapeHtml,
        apiFetch,
        getProducts,
        syncProductsFromServer,
        getSettings,
        syncSettingsFromServer,
        buildWhatsAppInquiryUrl,
        openWhatsAppForProduct,
        openGeneralWhatsAppChat,
        getCart,
        addToCart,
        updateCartItemQuantity,
        removeCartItem,
        clearCart,
        adminApi
    };
})();
