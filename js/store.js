/**
 * 001studio | Data Layer & State Store
 * Manages Products, Cart, Orders, and Settings with LocalStorage persistence & Supabase readiness.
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

    // Initialize Products
    function initProducts() {
        const stored = localStorage.getItem(PRODUCTS_KEY);
        if (!stored) {
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(defaultProducts));
            return defaultProducts;
        }
        try {
            return JSON.parse(stored);
        } catch (e) {
            return defaultProducts;
        }
    }

    // Initialize Settings
    function initSettings() {
        const stored = localStorage.getItem(SETTINGS_KEY);
        if (!stored) {
            const defaults = {
                bankDetails: window.STUDIO_CONFIG.bankDetails,
                shipping: window.STUDIO_CONFIG.shipping,
                whatsappNumber: window.STUDIO_CONFIG.whatsappNumber
            };
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaults));
            return defaults;
        }
        try {
            return JSON.parse(stored);
        } catch (e) {
            return window.STUDIO_CONFIG;
        }
    }

    // Cart Operations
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

    // Orders Operations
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

    function createOrder(orderData) {
        const orders = getOrders();
        
        // Generate stylish Sri Lanka order number
        const randomDigits = Math.floor(10000 + Math.random() * 90000);
        const orderNumber = `001-LK-${randomDigits}`;

        const newOrder = {
            id: 'ord_' + Date.now(),
            orderNumber: orderNumber,
            createdAt: new Date().toISOString(),
            status: orderData.paymentMethod === 'COD' ? 'Confirmed (COD)' : 'Awaiting Slip Verification',
            paymentStatus: orderData.paymentMethod === 'COD' ? 'Pending (COD)' : 'Verification Required',
            ...orderData
        };

        orders.unshift(newOrder);
        saveOrders(orders);

        // Deduct inventory
        deductInventory(orderData.items);

        // Clear cart after placing order
        clearCart();

        return newOrder;
    }

    function updateOrderStatus(orderId, newStatus, courierTrackingNo = '') {
        const orders = getOrders();
        const order = orders.find(o => o.id === orderId || o.orderNumber === orderId);
        if (order) {
            order.status = newStatus;
            if (courierTrackingNo) {
                order.courierTrackingNo = courierTrackingNo;
            }
            if (newStatus.toLowerCase().includes('paid') || newStatus.toLowerCase().includes('verified')) {
                order.paymentStatus = 'Verified & Paid';
            }
            saveOrders(orders);
            return order;
        }
        return null;
    }

    // Inventory Control
    function deductInventory(items) {
        const products = initProducts();
        items.forEach(item => {
            const product = products.find(p => p.id === item.id);
            if (product && product.inventory && product.inventory[item.size]) {
                product.inventory[item.size] = Math.max(0, product.inventory[item.size] - item.quantity);
            }
        });
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    }

    function updateProductPrice(productId, priceLKR, priceUSD) {
        const products = initProducts();
        const product = products.find(p => p.id === productId);
        if (product) {
            product.priceLKR = parseFloat(priceLKR);
            product.priceUSD = parseFloat(priceUSD);
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
            return product;
        }
        return null;
    }

    function updateProductStock(productId, size, stock) {
        const products = initProducts();
        const product = products.find(p => p.id === productId);
        if (product) {
            if (!product.inventory) product.inventory = {};
            product.inventory[size] = parseInt(stock, 10);
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
            return product;
        }
        return null;
    }

    // Product Full CRUD Operations
    function createProduct(productData) {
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
        return newProduct;
    }

    function updateProduct(productId, productData) {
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
        return updated;
    }

    function deleteProduct(productId) {
        let products = initProducts();
        const beforeCount = products.length;
        products = products.filter(p => p.id !== productId);
        if (products.length === beforeCount) return false;
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
        return true;
    }

    function resetDefaultProducts() {
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(defaultProducts));
        return defaultProducts;
    }

    // Settings Operations
    function getSettings() {
        return initSettings();
    }

    function saveSettings(newSettings) {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
        return newSettings;
    }

    // 1-Click Store Backup & Restore
    function exportBackup() {
        return {
            version: "1.0",
            exportedAt: new Date().toISOString(),
            store: "001studio",
            products: initProducts(),
            orders: getOrders(),
            settings: getSettings()
        };
    }

    function importBackup(backupData) {
        if (!backupData || typeof backupData !== 'object') {
            throw new Error("Invalid backup data format.");
        }
        if (Array.isArray(backupData.products)) {
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(backupData.products));
        }
        if (Array.isArray(backupData.orders)) {
            saveOrders(backupData.orders);
        }
        if (backupData.settings && typeof backupData.settings === 'object') {
            saveSettings(backupData.settings);
        }
        return true;
    }

    return {
        getProducts: initProducts,
        createProduct,
        updateProduct,
        deleteProduct,
        resetDefaultProducts,
        updateProductPrice,
        updateProductStock,
        getCart,
        addToCart,
        updateCartItemQuantity,
        removeCartItem,
        clearCart,
        getOrders,
        createOrder,
        updateOrderStatus,
        getSettings,
        saveSettings,
        exportBackup,
        importBackup
    };
})();
