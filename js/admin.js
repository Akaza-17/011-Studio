/**
 * 001studio | Admin Management Portal
 * Visual Garment CRUD, Supabase Cloud Synchronization & Settings Management.
 * Tailored for Netlify Showcase & WhatsApp Concierge commerce.
 */

window.StudioAdmin = (function () {
    let isAuthenticated = false;
    let selectedOrderForModal = null;
    let currentUploadedImageDataUrl = null;
    let inventorySearchQuery = '';

    function init() {
        setupEventListeners();

        // Restore active session if already authenticated in this tab
        if (sessionStorage.getItem('001_admin_authenticated') === 'true') {
            isAuthenticated = true;
            document.body.classList.add('admin-mode-active');
        }

        // Listen for live cloud product updates
        window.addEventListener('studio:products-updated', () => {
            if (isAuthenticated) {
                renderInventoryTable();
            }
        });
    }

    function openLoginModal() {
        const modal = document.getElementById('admin-login-modal');
        if (!modal) {
            const fallback = prompt("Enter 001studio Admin Passkey:");
            if (fallback === (window.STUDIO_CONFIG?.adminPasskey || 'Studio001@')) {
                isAuthenticated = true;
                sessionStorage.setItem('001_admin_authenticated', 'true');
                document.body.classList.add('admin-mode-active');
                openAdminModal();
            }
            return;
        }
        const input = document.getElementById('admin-passkey-input');
        if (input) input.value = '';
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            input?.focus();
        }, 10);
    }

    function closeLoginModal() {
        const modal = document.getElementById('admin-login-modal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }

    function verifyPasskey() {
        const input = document.getElementById('admin-passkey-input');
        const passkey = input ? input.value.trim() : '';
        const correctPasskey = window.STUDIO_CONFIG?.adminPasskey || 'Studio001@';

        if (passkey === correctPasskey) {
            isAuthenticated = true;
            sessionStorage.setItem('001_admin_authenticated', 'true');
            document.body.classList.add('admin-mode-active');
            closeLoginModal();
            window.showToast?.("Admin Access Granted", "success");
            openAdminModal();
        } else {
            window.showToast?.("Invalid passkey. Access denied.", "error");
            if (input) {
                input.value = '';
                input.focus();
            }
        }
    }

    // Authenticate Admin with Passkey
    function authenticate() {
        if (isAuthenticated) {
            openAdminModal();
            return;
        }
        openLoginModal();
    }

    // Open Admin Modal (Default to Garments Catalog)
    function openAdminModal() {
        const modal = document.getElementById('admin-modal');
        if (!modal) return;

        renderDashboardMetrics();
        renderInventoryTable();
        renderSettingsForm();
        renderOrdersList('ALL');

        // Set default active tab to Inventory (Garments)
        const tabs = document.querySelectorAll('.admin-tab-btn');
        tabs.forEach(t => {
            if (t.getAttribute('data-tab') === 'inventory') {
                t.classList.remove('bg-[#F4F1EA]', 'text-[#736B63]');
                t.classList.add('bg-[#1A1A1A]', 'text-white');
            } else {
                t.classList.remove('bg-[#1A1A1A]', 'text-white');
                t.classList.add('bg-[#F4F1EA]', 'text-[#736B63]');
            }
        });

        document.querySelectorAll('.admin-tab-view').forEach(v => v.classList.add('hidden'));
        document.getElementById('admin-tab-inventory')?.classList.remove('hidden');

        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.admin-panel')?.classList.remove('scale-95');
        }, 10);
    }

    function closeAdminModal() {
        const modal = document.getElementById('admin-modal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        modal.querySelector('.admin-panel')?.classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }

    // Render Metrics
    function renderDashboardMetrics() {
        const products = window.StudioStore.getProducts();
        const orders = window.StudioStore.getOrders();
        const isCloud = window.StudioStore.isCloudConnected();

        const elTotalProd = document.getElementById('metric-total-orders'); // Reused / updated
        const elSyncStatus = document.getElementById('metric-pending-slips');
        const elWhatsapp = document.getElementById('metric-pending-cod');
        const elSales = document.getElementById('metric-total-sales');

        const settings = window.StudioStore.getSettings();

        if (elTotalProd) elTotalProd.textContent = products.length;
        if (elSyncStatus) {
            elSyncStatus.textContent = isCloud ? "Supabase Cloud" : "Local Storage";
            elSyncStatus.className = `serif-heading text-lg font-bold ${isCloud ? 'text-emerald-700' : 'text-amber-600'}`;
        }
        if (elWhatsapp) {
            elWhatsapp.textContent = settings.whatsappNumber ? `+${settings.whatsappNumber.replace(/[^0-9]/g, '')}` : "Not Set";
            elWhatsapp.className = "serif-heading text-base font-bold text-[#1A1A1A]";
        }
        if (elSales) {
            const totalStock = products.reduce((sum, p) => {
                const inv = p.inventory || {};
                return sum + Object.values(inv).reduce((a, b) => a + (Number(b) || 0), 0);
            }, 0);
            elSales.textContent = `${totalStock} Units`;
        }
    }

    // Render Inventory Table with Full Visual CRUD & Quick Controls
    function renderInventoryTable() {
        const allProducts = window.StudioStore.getProducts();
        const tbody = document.getElementById('admin-inventory-tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        let products = allProducts;
        if (inventorySearchQuery) {
            const q = inventorySearchQuery.toLowerCase();
            products = allProducts.filter(p => 
                (p.title && p.title.toLowerCase().includes(q)) || 
                (p.fabric && p.fabric.toLowerCase().includes(q))
            );
        }

        if (products.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="py-12 text-center text-[#736B63]">
                        <i class="fa-solid fa-shirt text-3xl mb-3 text-[#D5CCBE] block"></i>
                        <p class="font-semibold text-sm">No garments found in store catalog.</p>
                        <p class="text-xs mt-1">Click "+ Add New Garment" above to introduce your first piece.</p>
                    </td>
                </tr>
            `;
            return;
        }

        products.forEach(p => {
            const tr = document.createElement('tr');
            tr.className = 'border-b border-[#EAE5DC] text-xs hover:bg-[#F9F7F5] transition-colors';

            const inventory = p.inventory || {};
            let sizeInputsHtml = '';
            ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'].forEach(sz => {
                const count = inventory[sz] !== undefined ? inventory[sz] : 10;
                sizeInputsHtml += `
                    <div class="flex flex-col items-center">
                        <span class="text-[9px] text-[#736B63] font-bold">${sz}</span>
                        <input type="number" min="0" value="${count}" 
                            class="stock-input w-11 text-center bg-white border border-[#D5CCBE] rounded py-0.5 text-xs font-semibold focus:border-[#1A1A1A] outline-none" 
                            data-prod-id="${p.id}" data-size="${sz}">
                    </div>
                `;
            });

            tr.innerHTML = `
                <td class="py-3 px-4">
                    <div class="flex items-center space-x-3">
                        <img src="${p.image}" class="w-10 h-12 object-cover rounded-lg bg-[#EAE5DC] shrink-0 shadow-sm" alt="${p.title}" onerror="this.src='https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio'">
                        <div>
                            <strong class="text-[#1A1A1A] block text-sm">${p.title}</strong>
                            <div class="flex items-center space-x-2 mt-0.5">
                                <span class="bg-[#EAE5DC] text-[#1A1A1A] text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">${p.fabric}</span>
                                <span class="text-[10px] text-[#736B63]">ID #${p.id}</span>
                            </div>
                        </div>
                    </div>
                </td>
                <td class="py-3 px-4 whitespace-nowrap">
                    <div class="flex items-center space-x-1">
                        <span class="text-[10px] text-[#736B63]">Rs.</span>
                        <input type="number" value="${p.priceLKR}" class="price-input w-24 bg-white border border-[#D5CCBE] rounded px-2 py-1 text-xs font-bold focus:border-[#1A1A1A] outline-none" data-prod-id="${p.id}">
                    </div>
                    <span class="text-[10px] text-[#736B63] block mt-1">($${p.priceUSD ? p.priceUSD.toFixed(2) : ((p.priceLKR || 0)/300).toFixed(2)})</span>
                </td>
                <td class="py-3 px-4">
                    <div class="flex items-center space-x-2 overflow-x-auto py-1">
                        ${sizeInputsHtml}
                    </div>
                </td>
                <td class="py-3 px-4 text-right whitespace-nowrap">
                    <div class="flex items-center justify-end space-x-1.5">
                        <button class="save-prod-btn bg-[#1A1A1A] hover:bg-[#C5A880] text-white px-2.5 py-1.5 rounded-lg transition-colors text-[10px] font-semibold flex items-center space-x-1 cursor-pointer" data-prod-id="${p.id}" title="Save quick price & stock changes">
                            <i class="fa-solid fa-check text-[10px]"></i>
                            <span>Save</span>
                        </button>
                        <button class="edit-prod-btn bg-white hover:bg-[#F4F1EA] text-[#1A1A1A] border border-[#D5CCBE] px-2.5 py-1.5 rounded-lg transition-colors text-[10px] font-semibold flex items-center space-x-1 cursor-pointer" data-prod-id="${p.id}" title="Edit garment photo, story & details">
                            <i class="fa-solid fa-pen-to-square text-[#C5A880] text-[10px]"></i>
                            <span>Edit</span>
                        </button>
                        <button class="delete-prod-btn bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1.5 rounded-lg transition-colors text-[10px] font-semibold flex items-center space-x-1 cursor-pointer" data-prod-id="${p.id}" title="Remove garment">
                            <i class="fa-solid fa-trash-can text-[10px]"></i>
                            <span>Delete</span>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Bind quick Save buttons (inline price and stock)
        tbody.querySelectorAll('.save-prod-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const prodId = parseInt(e.currentTarget.getAttribute('data-prod-id'), 10);
                const row = e.currentTarget.closest('tr');
                const newPrice = parseFloat(row.querySelector('.price-input').value) || 0;

                const inventory = {};
                row.querySelectorAll('.stock-input').forEach(inp => {
                    const sz = inp.getAttribute('data-size');
                    inventory[sz] = parseInt(inp.value, 10) || 0;
                });

                await window.StudioStore.updateProduct(prodId, {
                    priceLKR: newPrice,
                    priceUSD: parseFloat((newPrice / 300).toFixed(2)),
                    inventory
                });

                window.showToast?.(`Garment #${prodId} updated and synced!`, 'success');
                if (typeof window.renderProducts === 'function') {
                    window.renderProducts();
                }
            });
        });

        // Bind Edit buttons (open visual modal)
        tbody.querySelectorAll('.edit-prod-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const prodId = parseInt(e.currentTarget.getAttribute('data-prod-id'), 10);
                openProductFormModal(prodId);
            });
        });

        // Bind Delete buttons (confirm and delete)
        tbody.querySelectorAll('.delete-prod-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const prodId = parseInt(e.currentTarget.getAttribute('data-prod-id'), 10);
                const prod = window.StudioStore.getProducts().find(p => p.id === prodId);
                const title = prod ? prod.title : `Garment #${prodId}`;
                if (confirm(`Are you sure you want to remove "${title}" from your showcase catalog?`)) {
                    await window.StudioStore.deleteProduct(prodId);
                    window.showToast?.(`"${title}" was removed.`, 'success');
                    renderInventoryTable();
                    renderDashboardMetrics();
                    if (typeof window.renderProducts === 'function') {
                        window.renderProducts();
                    }
                }
            });
        });
    }

    // Open Visual Garment Modal (Add or Edit)
    function openProductFormModal(productId = null) {
        const modal = document.getElementById('admin-product-modal');
        if (!modal) return;

        currentUploadedImageDataUrl = null;
        const formId = document.getElementById('prod-form-id');
        const formTitle = document.getElementById('prod-form-title');
        const formFabric = document.getElementById('prod-form-fabric');
        const formPriceLkr = document.getElementById('prod-form-price-lkr');
        const formPriceUsd = document.getElementById('prod-form-price-usd');
        const formImgUrl = document.getElementById('prod-form-img-url');
        const formFileInput = document.getElementById('prod-form-file-input');
        const formImgPreview = document.getElementById('prod-form-img-preview');
        const formDesc = document.getElementById('prod-form-desc');
        const formHandfeel = document.getElementById('prod-form-handfeel');
        const stockGrid = document.getElementById('prod-form-stock-grid');
        const modalTitle = document.getElementById('admin-prod-modal-title');

        if (formFileInput) formFileInput.value = '';

        const allSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

        if (productId) {
            const product = window.StudioStore.getProducts().find(p => p.id === productId);
            if (!product) return;

            modalTitle.textContent = `Edit Garment: ${product.title}`;
            formId.value = product.id;
            formTitle.value = product.title || '';
            formFabric.value = product.fabric || 'Linen';
            formPriceLkr.value = product.priceLKR || '';
            formPriceUsd.value = product.priceUSD || ((product.priceLKR || 0) / 300).toFixed(2);

            if (product.image && product.image.startsWith('data:')) {
                currentUploadedImageDataUrl = product.image;
                formImgUrl.value = '';
            } else {
                formImgUrl.value = product.image || '';
            }
            formImgPreview.src = product.image || 'https://placehold.co/600x800/EAE5DC/1A1A1A?text=Preview';

            formDesc.value = product.description || '';
            formHandfeel.value = product.handFeel || '';

            const inventory = product.inventory || {};
            stockGrid.innerHTML = '';
            allSizes.forEach(sz => {
                const count = inventory[sz] !== undefined ? inventory[sz] : 10;
                stockGrid.innerHTML += `
                    <div class="flex flex-col items-center bg-[#F9F7F5] p-2 rounded-xl border border-[#EAE5DC]">
                        <span class="text-[10px] font-bold text-[#1A1A1A] uppercase">${sz}</span>
                        <input type="number" min="0" value="${count}" 
                            class="modal-stock-input w-full text-center bg-white border border-[#D5CCBE] rounded py-1 text-xs font-bold mt-1 focus:border-[#1A1A1A] outline-none" 
                            data-size="${sz}">
                    </div>
                `;
            });
        } else {
            modalTitle.textContent = 'Add New Garment to Showcase';
            formId.value = '';
            formTitle.value = '';
            formFabric.value = 'Linen';
            formPriceLkr.value = '';
            formPriceUsd.value = '';
            formImgUrl.value = '';
            formImgPreview.src = 'https://placehold.co/600x800/EAE5DC/1A1A1A?text=Preview';
            formDesc.value = 'Handcrafted by women artisans in Sri Lanka.';
            formHandfeel.value = 'Breathable, lightweight tropical drape.';

            stockGrid.innerHTML = '';
            allSizes.forEach(sz => {
                stockGrid.innerHTML += `
                    <div class="flex flex-col items-center bg-[#F9F7F5] p-2 rounded-xl border border-[#EAE5DC]">
                        <span class="text-[10px] font-bold text-[#1A1A1A] uppercase">${sz}</span>
                        <input type="number" min="0" value="10" 
                            class="modal-stock-input w-full text-center bg-white border border-[#D5CCBE] rounded py-1 text-xs font-bold mt-1 focus:border-[#1A1A1A] outline-none" 
                            data-size="${sz}">
                    </div>
                `;
            });
        }

        modal.classList.remove('hidden');
    }

    function closeProductFormModal() {
        const modal = document.getElementById('admin-product-modal');
        if (modal) modal.classList.add('hidden');
    }

    // Render Store & Cloud Settings Form
    function renderSettingsForm() {
        const settings = window.StudioStore.getSettings();
        const isCloud = window.StudioStore.isCloudConnected();

        const whatsappInp = document.getElementById('setting-whatsapp');
        if (whatsappInp) {
            whatsappInp.value = settings.whatsappNumber || window.STUDIO_CONFIG?.whatsappNumber || "94770000000";
        }

        const supabaseUrlInp = document.getElementById('setting-supabase-url');
        if (supabaseUrlInp) {
            supabaseUrlInp.value = settings.supabaseUrl || window.STUDIO_CONFIG?.supabase?.url || "";
        }

        const supabaseKeyInp = document.getElementById('setting-supabase-key');
        if (supabaseKeyInp) {
            supabaseKeyInp.value = settings.supabaseAnonKey || window.STUDIO_CONFIG?.supabase?.anonKey || "";
        }

        const cloudBadge = document.getElementById('admin-cloud-sync-badge');
        if (cloudBadge) {
            if (isCloud) {
                cloudBadge.innerHTML = `
                    <span class="inline-flex items-center space-x-1.5 bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full">
                        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>🟢 Supabase Cloud Active (Real-time Multi-device Sync)</span>
                    </span>
                `;
            } else {
                cloudBadge.innerHTML = `
                    <span class="inline-flex items-center space-x-1.5 bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full">
                        <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                        <span>🟡 Local Storage Mode (Connect Supabase below for global sync)</span>
                    </span>
                `;
            }
        }

        // WhatsApp preview link
        const whatsappPreview = document.getElementById('admin-whatsapp-preview');
        if (whatsappPreview && settings.whatsappNumber) {
            const clean = settings.whatsappNumber.replace(/[^0-9]/g, '');
            whatsappPreview.href = `https://wa.me/${clean}`;
            whatsappPreview.textContent = `wa.me/${clean}`;
        }
    }

    // Orders Rendering (History / Inquiries)
    function renderOrdersList(filter = 'ALL') {
        const orders = window.StudioStore.getOrders();
        const tbody = document.getElementById('admin-orders-tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (orders.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-12 text-center text-[#736B63]">
                        <i class="fa-solid fa-clock-rotate-left text-3xl mb-3 text-[#D5CCBE] block"></i>
                        <p class="font-semibold text-sm">No recorded inquiry orders yet.</p>
                        <p class="text-xs mt-1">Direct WhatsApp inquiries open directly in your WhatsApp phone application.</p>
                    </td>
                </tr>
            `;
            return;
        }

        orders.forEach(o => {
            const tr = document.createElement('tr');
            tr.className = 'border-b border-[#EAE5DC] text-xs hover:bg-[#F9F7F5] transition-colors';
            tr.innerHTML = `
                <td class="py-3 px-4 font-mono font-bold text-[#1A1A1A]">${o.orderNumber || o.id}</td>
                <td class="py-3 px-4 text-[#736B63]">${new Date(o.createdAt).toLocaleDateString()}</td>
                <td class="py-3 px-4 font-semibold text-[#1A1A1A]">${o.customerName || 'WhatsApp Customer'}</td>
                <td class="py-3 px-4 text-[#736B63]">${o.paymentMethod || 'WhatsApp'}</td>
                <td class="py-3 px-4 font-bold text-[#1A1A1A]">Rs. ${(o.totalAmountLKR || 0).toLocaleString()}</td>
                <td class="py-3 px-4"><span class="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[10px] font-bold">${o.status || 'Received'}</span></td>
                <td class="py-3 px-4 text-right">
                    <a href="https://wa.me/${(o.customerPhone || '').replace(/[^0-9]/g, '')}" target="_blank" class="text-emerald-700 hover:text-emerald-900 font-bold flex items-center justify-end space-x-1">
                        <i class="fa-brands fa-whatsapp text-sm"></i>
                        <span>Reply</span>
                    </a>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Setup Admin Event Listeners
    function setupEventListeners() {
        // Triggers to open Admin
        document.getElementById('admin-portal-trigger')?.addEventListener('click', authenticate);
        document.getElementById('nav-admin-btn')?.addEventListener('click', authenticate);
        document.getElementById('mobile-admin-btn')?.addEventListener('click', authenticate);
        document.getElementById('hero-admin-btn')?.addEventListener('click', authenticate);
        document.getElementById('admin-close')?.addEventListener('click', () => {
            if (window.location.pathname.includes('admin')) {
                window.location.href = 'index.html';
            } else {
                closeAdminModal();
            }
        });
        document.getElementById('admin-lock-btn')?.addEventListener('click', () => {
            isAuthenticated = false;
            sessionStorage.removeItem('001_admin_authenticated');
            document.body.classList.remove('admin-mode-active');
            closeAdminModal();
            window.showToast?.("Admin Portal Locked", "info");
            openLoginModal();
        });

        // Passkey Login Modal Listeners
        document.getElementById('admin-login-submit-btn')?.addEventListener('click', verifyPasskey);
        document.getElementById('admin-login-cancel-btn')?.addEventListener('click', closeLoginModal);
        document.getElementById('admin-passkey-input')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                verifyPasskey();
            }
        });
        document.getElementById('admin-login-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'admin-login-modal') closeLoginModal();
        });

        // Product Modal Triggers
        document.getElementById('admin-prod-close-btn')?.addEventListener('click', closeProductFormModal);
        document.getElementById('admin-prod-cancel-btn')?.addEventListener('click', closeProductFormModal);
        document.getElementById('admin-add-product-btn')?.addEventListener('click', () => {
            openProductFormModal(null);
        });

        // Fast Admin Inventory Search Filter
        document.getElementById('admin-inventory-search')?.addEventListener('input', (e) => {
            inventorySearchQuery = e.target.value.trim();
            renderInventoryTable();
        });

        // Auto calculate USD
        document.getElementById('prod-auto-calc-usd')?.addEventListener('click', () => {
            const lkr = parseFloat(document.getElementById('prod-form-price-lkr').value) || 0;
            if (lkr > 0) {
                document.getElementById('prod-form-price-usd').value = (lkr / 300).toFixed(2);
            }
        });

        // Local Device Photo Upload (FileReader Data URL)
        const fileInput = document.getElementById('prod-form-file-input');
        fileInput?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
                currentUploadedImageDataUrl = evt.target.result;
                const preview = document.getElementById('prod-form-img-preview');
                if (preview) preview.src = currentUploadedImageDataUrl;
                const urlInp = document.getElementById('prod-form-img-url');
                if (urlInp) urlInp.value = '';
            };
            reader.readAsDataURL(file);
        });

        // Image URL input live preview
        const urlInput = document.getElementById('prod-form-img-url');
        urlInput?.addEventListener('input', (e) => {
            const val = e.target.value.trim();
            if (val) {
                currentUploadedImageDataUrl = null;
                const preview = document.getElementById('prod-form-img-preview');
                if (preview) preview.src = val;
            }
        });

        // Image Preview Error Fallback
        const imgPreview = document.getElementById('prod-form-img-preview');
        imgPreview?.addEventListener('error', function () {
            this.src = "https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio";
        });

        // Product Form Submit (Add or Edit)
        document.getElementById('admin-product-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = e.target.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Saving...';
            }

            const idVal = document.getElementById('prod-form-id').value;
            const title = document.getElementById('prod-form-title').value.trim();
            const fabric = document.getElementById('prod-form-fabric').value;
            const priceLKR = parseFloat(document.getElementById('prod-form-price-lkr').value) || 0;
            let priceUSD = parseFloat(document.getElementById('prod-form-price-usd').value);
            if (isNaN(priceUSD) || priceUSD <= 0) {
                priceUSD = parseFloat((priceLKR / 300).toFixed(2));
            }

            const urlVal = document.getElementById('prod-form-img-url').value.trim();
            let image = currentUploadedImageDataUrl || urlVal;
            if (!image) {
                if (idVal) {
                    const existing = window.StudioStore.getProducts().find(p => p.id === parseInt(idVal, 10));
                    image = existing ? existing.image : 'https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio';
                } else {
                    image = 'https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio';
                }
            }

            const description = document.getElementById('prod-form-desc').value.trim() || 'Handcrafted by women artisans in Sri Lanka.';
            const handFeel = document.getElementById('prod-form-handfeel').value.trim() || 'Breathable, lightweight tropical drape.';

            const inventory = {};
            const availableSizes = [];
            document.querySelectorAll('#prod-form-stock-grid .modal-stock-input').forEach(inp => {
                const sz = inp.getAttribute('data-size');
                const qty = parseInt(inp.value, 10) || 0;
                inventory[sz] = qty;
                if (qty > 0) availableSizes.push(sz);
            });

            const productData = {
                title,
                fabric,
                priceLKR,
                priceUSD,
                image,
                description,
                handFeel,
                sizes: availableSizes.length > 0 ? availableSizes : ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
                inventory
            };

            try {
                if (idVal) {
                    await window.StudioStore.updateProduct(parseInt(idVal, 10), productData);
                    window.showToast?.(`Garment "${title}" updated successfully!`, 'success');
                } else {
                    await window.StudioStore.createProduct(productData);
                    window.showToast?.(`Garment "${title}" added to your catalog!`, 'success');
                }
            } catch (err) {
                window.showToast?.(`Error saving garment: ${err.message}`, 'error');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = 'Save Garment';
                }
            }

            closeProductFormModal();
            renderInventoryTable();
            renderDashboardMetrics();
            if (typeof window.renderProducts === 'function') {
                window.renderProducts();
            }
        });

        // 1-Click Backup Export
        document.getElementById('admin-export-backup-btn')?.addEventListener('click', () => {
            const backup = window.StudioStore.exportBackup();
            const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup, null, 2));
            const downloadAnchor = document.createElement('a');
            const dateStr = new Date().toISOString().slice(0, 10);
            downloadAnchor.setAttribute("href", jsonStr);
            downloadAnchor.setAttribute("download", `001studio-products-backup-${dateStr}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
            window.showToast?.('Products backup JSON downloaded!', 'success');
        });

        // 1-Click Backup Restore
        const backupInput = document.getElementById('admin-backup-file-input');
        document.getElementById('admin-import-backup-btn')?.addEventListener('click', () => {
            backupInput?.click();
        });

        backupInput?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data = JSON.parse(evt.target.result);
                    window.StudioStore.importBackup(data);
                    window.showToast?.('Garments and settings restored successfully!', 'success');
                    renderDashboardMetrics();
                    renderInventoryTable();
                    renderSettingsForm();
                    if (typeof window.renderProducts === 'function') {
                        window.renderProducts();
                    }
                } catch (err) {
                    window.showToast?.('Failed to restore backup: ' + err.message, 'error');
                }
                e.target.value = '';
            };
            reader.readAsText(file);
        });

        // Reset Demo Catalog
        document.getElementById('admin-reset-catalog-btn')?.addEventListener('click', () => {
            if (confirm("Reset catalog back to initial factory demo garments?")) {
                window.StudioStore.resetDefaultProducts();
                window.showToast?.('Catalog reset to factory demo garments.', 'success');
                renderInventoryTable();
                renderDashboardMetrics();
                if (typeof window.renderProducts === 'function') {
                    window.renderProducts();
                }
            }
        });

        // Admin Navigation Tabs (Inventory, Settings, Orders)
        const tabs = document.querySelectorAll('.admin-tab-btn');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                tabs.forEach(t => {
                    t.classList.remove('bg-[#1A1A1A]', 'text-white');
                    t.classList.add('bg-[#F4F1EA]', 'text-[#736B63]');
                });
                const target = e.currentTarget;
                target.classList.remove('bg-[#F4F1EA]', 'text-[#736B63]');
                target.classList.add('bg-[#1A1A1A]', 'text-white');

                const view = target.getAttribute('data-tab');
                document.querySelectorAll('.admin-tab-view').forEach(v => v.classList.add('hidden'));
                document.getElementById(`admin-tab-${view}`)?.classList.remove('hidden');
            });
        });

        // Test Supabase Cloud Connection Button
        document.getElementById('admin-test-supabase-btn')?.addEventListener('click', async () => {
            const url = document.getElementById('setting-supabase-url')?.value.trim();
            const key = document.getElementById('setting-supabase-key')?.value.trim();
            const btn = document.getElementById('admin-test-supabase-btn');

            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Testing...';
            }

            const result = await window.StudioStore.testSupabaseConnection(url, key);

            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-bolt mr-1"></i> Test Connection';
            }

            if (result.success) {
                window.showToast?.(result.message, 'success');
            } else {
                window.showToast?.(result.message, 'error');
            }
        });

        // Sync Now from Supabase Button
        document.getElementById('admin-sync-cloud-btn')?.addEventListener('click', async () => {
            const btn = document.getElementById('admin-sync-cloud-btn');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Syncing...';
            }

            const products = await window.StudioStore.syncProductsFromCloud();

            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-arrows-rotate mr-1"></i> Sync Cloud Catalog';
            }

            if (products) {
                window.showToast?.(`Synced ${products.length} garments from Supabase cloud!`, 'success');
                renderInventoryTable();
                renderDashboardMetrics();
                if (typeof window.renderProducts === 'function') {
                    window.renderProducts();
                }
            } else {
                window.showToast?.('No products found or cloud sync failed. Check Supabase credentials.', 'error');
            }
        });

        // Save Settings Form
        document.getElementById('admin-settings-form')?.addEventListener('submit', (e) => {
            e.preventDefault();

            const whatsappNumber = document.getElementById('setting-whatsapp').value.trim();
            const supabaseUrl = document.getElementById('setting-supabase-url')?.value.trim() || '';
            const supabaseAnonKey = document.getElementById('setting-supabase-key')?.value.trim() || '';

            const newSettings = {
                whatsappNumber,
                supabaseUrl,
                supabaseAnonKey
            };

            window.StudioStore.saveSettings(newSettings);
            renderSettingsForm();
            renderDashboardMetrics();
            window.showToast?.('WhatsApp number & Supabase settings saved successfully!', 'success');
        });
    }

    return {
        init,
        open: authenticate,
        authenticate
    };
})();
