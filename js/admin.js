/**
 * 001studio | Admin Management Portal
 * Order Fulfillment, Bank Slip Reviewer, Inventory & Settings Management.
 * Includes complete visual CRUD for garments, image uploads, 1-click backup/restore, and courier CSV export.
 */

window.StudioAdmin = (function () {
    let isAuthenticated = false;
    let selectedOrderForModal = null;
    let currentUploadedImageDataUrl = null;

    function init() {
        setupEventListeners();
    }

    // Authenticate Admin with Passkey
    function authenticate() {
        if (isAuthenticated) {
            openAdminModal();
            return;
        }

        const passkey = prompt("Enter 001studio Admin Passkey (Default: 001admin):");
        if (!passkey) return;

        if (passkey === window.STUDIO_CONFIG.adminPasskey) {
            isAuthenticated = true;
            window.showToast?.("Admin Access Granted", "success");
            openAdminModal();
        } else {
            window.showToast?.("Invalid passkey. Access denied.", "error");
        }
    }

    // Open Admin Modal
    function openAdminModal() {
        const modal = document.getElementById('admin-modal');
        if (!modal) return;

        renderDashboardMetrics();
        renderOrdersList('ALL');
        renderInventoryTable();
        renderSettingsForm();

        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.admin-panel').classList.remove('scale-95');
        }, 10);
    }

    function closeAdminModal() {
        const modal = document.getElementById('admin-modal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        modal.querySelector('.admin-panel').classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }

    // Render Metrics
    function renderDashboardMetrics() {
        const orders = window.StudioStore.getOrders();

        const totalOrders = orders.length;
        const pendingSlips = orders.filter(o => o.status.includes('Awaiting Slip') || o.paymentStatus.includes('Verification')).length;
        const pendingCod = orders.filter(o => o.paymentMethod === 'COD' && !o.status.includes('Delivered') && !o.status.includes('Dispatched')).length;
        const totalSalesLKR = orders.reduce((sum, o) => sum + (o.totalAmountLKR || 0), 0);

        const elTotal = document.getElementById('metric-total-orders');
        const elSlips = document.getElementById('metric-pending-slips');
        const elCod = document.getElementById('metric-pending-cod');
        const elSales = document.getElementById('metric-total-sales');

        if (elTotal) elTotal.textContent = totalOrders;
        if (elSlips) elSlips.textContent = pendingSlips;
        if (elCod) elCod.textContent = pendingCod;
        if (elSales) elSales.textContent = `Rs. ${totalSalesLKR.toLocaleString()}`;
    }

    // Render Orders Table
    function renderOrdersList(filter = 'ALL') {
        const orders = window.StudioStore.getOrders();
        const tbody = document.getElementById('admin-orders-tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        let filtered = orders;
        if (filter === 'BANK_TRANSFER') {
            filtered = orders.filter(o => o.paymentMethod === 'BANK_TRANSFER');
        } else if (filter === 'COD') {
            filtered = orders.filter(o => o.paymentMethod === 'COD');
        } else if (filter === 'PENDING') {
            filtered = orders.filter(o => o.status.includes('Awaiting') || o.status.includes('Confirmed (COD)'));
        }

        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center py-8 text-xs text-[#736B63]">
                        No orders found in this category. Place a test order through the storefront!
                    </td>
                </tr>
            `;
            return;
        }

        filtered.forEach(order => {
            const tr = document.createElement('tr');
            tr.className = 'border-b border-[#EAE5DC] hover:bg-[#F9F7F5] transition-colors text-xs';

            // Status Badge styling
            let statusBadge = '';
            if (order.status.includes('Awaiting Slip')) {
                statusBadge = '<span class="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-[10px] font-semibold">Slip Verification Needed</span>';
            } else if (order.status.includes('Confirmed (COD)')) {
                statusBadge = '<span class="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full text-[10px] font-semibold">COD Confirmed</span>';
            } else if (order.status.includes('Dispatched')) {
                statusBadge = '<span class="bg-purple-100 text-purple-800 px-2.5 py-1 rounded-full text-[10px] font-semibold">Dispatched</span>';
            } else if (order.status.includes('Paid') || order.status.includes('Delivered')) {
                statusBadge = '<span class="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-semibold">Delivered / Paid</span>';
            } else {
                statusBadge = `<span class="bg-gray-100 text-gray-800 px-2.5 py-1 rounded-full text-[10px] font-semibold">${order.status}</span>`;
            }

            const formattedDate = new Date(order.createdAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit'
            });

            tr.innerHTML = `
                <td class="py-3 px-4 font-mono font-bold text-[#1A1A1A]">${order.orderNumber}</td>
                <td class="py-3 px-4 text-[#736B63] whitespace-nowrap">${formattedDate}</td>
                <td class="py-3 px-4">
                    <strong class="text-[#1A1A1A] block">${order.customerName}</strong>
                    <span class="text-[10px] text-[#736B63]">${order.customerPhone} &bull; ${order.district}</span>
                </td>
                <td class="py-3 px-4">
                    <span class="font-medium text-[#1A1A1A]">${order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'}</span>
                    ${order.bankSlipUrl ? '<span class="ml-1 text-[#C5A880] text-[10px] font-bold"><i class="fa-solid fa-paperclip"></i> Slip Attached</span>' : ''}
                </td>
                <td class="py-3 px-4 font-bold text-[#1A1A1A]">Rs. ${order.totalAmountLKR.toLocaleString()}</td>
                <td class="py-3 px-4">${statusBadge}</td>
                <td class="py-3 px-4 text-right">
                    <button class="view-order-btn bg-[#1A1A1A] hover:bg-[#C5A880] text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer" data-id="${order.id}">
                        Manage
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Bind Manage buttons
        tbody.querySelectorAll('.view-order-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const orderId = e.currentTarget.getAttribute('data-id');
                openOrderDetailModal(orderId);
            });
        });
    }

    // Open Single Order Detail Modal (Review slip, change status, input courier tracking)
    function openOrderDetailModal(orderId) {
        const orders = window.StudioStore.getOrders();
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        selectedOrderForModal = order;
        const modal = document.getElementById('admin-order-detail-modal');

        document.getElementById('detail-order-number').textContent = order.orderNumber;
        document.getElementById('detail-customer-name').textContent = order.customerName;
        document.getElementById('detail-customer-email').textContent = order.customerEmail;
        document.getElementById('detail-customer-phone').textContent = order.customerPhone;
        document.getElementById('detail-delivery-address').textContent = `${order.deliveryAddress}, ${order.district}`;
        document.getElementById('detail-order-notes').textContent = order.deliveryNotes || 'None';
        document.getElementById('detail-payment-method').textContent = order.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : 'Direct Bank Transfer';
        document.getElementById('detail-current-status').textContent = order.status;
        document.getElementById('detail-courier-input').value = order.courierTrackingNo || '';

        // Render item list
        const itemsList = document.getElementById('detail-items-list');
        itemsList.innerHTML = '';
        order.items.forEach(it => {
            const div = document.createElement('div');
            div.className = 'flex items-center justify-between py-2 border-b border-[#EAE5DC] text-xs';
            div.innerHTML = `
                <div class="flex items-center space-x-3">
                    <img src="${it.image}" alt="${it.title}" class="w-10 h-12 object-cover rounded-lg bg-[#EAE5DC]" onerror="this.src='https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio'">
                    <div>
                        <strong class="text-[#1A1A1A]">${it.title}</strong>
                        <p class="text-[10px] text-[#736B63]">Size: ${it.size} | Qty: ${it.quantity}</p>
                    </div>
                </div>
                <strong class="text-[#1A1A1A]">Rs. ${(it.priceLKR * it.quantity).toLocaleString()}</strong>
            `;
            itemsList.appendChild(div);
        });

        // Totals
        document.getElementById('detail-subtotal').textContent = `Rs. ${order.subtotalLKR.toLocaleString()}`;
        document.getElementById('detail-shipping').textContent = `Rs. ${order.shippingFeeLKR.toLocaleString()}`;
        document.getElementById('detail-total').textContent = `Rs. ${order.totalAmountLKR.toLocaleString()}`;

        // Bank Slip Preview
        const slipContainer = document.getElementById('detail-slip-container');
        const slipImg = document.getElementById('detail-slip-img');
        const bankRefSpan = document.getElementById('detail-bank-ref');

        if (order.bankReferenceNo) {
            bankRefSpan.textContent = `Reference: ${order.bankReferenceNo}`;
            bankRefSpan.classList.remove('hidden');
        } else {
            bankRefSpan.classList.add('hidden');
        }

        if (order.bankSlipUrl) {
            slipImg.src = order.bankSlipUrl;
            slipContainer.classList.remove('hidden');
        } else {
            slipContainer.classList.add('hidden');
        }

        modal.classList.remove('hidden');
    }

    function closeOrderDetailModal() {
        document.getElementById('admin-order-detail-modal')?.classList.add('hidden');
    }

    // Render Inventory Table with Full Visual CRUD & Quick Inline Controls
    function renderInventoryTable() {
        const products = window.StudioStore.getProducts();
        const tbody = document.getElementById('admin-inventory-tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (products.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-10 text-xs text-[#736B63]">
                        No garments in catalog. Click <strong>"+ Add New Garment"</strong> above or <strong>"Reset Demo"</strong>.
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
                        <img src="${p.image}" class="w-10 h-12 object-cover rounded-lg bg-[#EAE5DC] shrink-0" alt="${p.title}" onerror="this.src='https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio'">
                        <div>
                            <strong class="text-[#1A1A1A] block">${p.title}</strong>
                            <span class="text-[10px] text-[#736B63]">${p.fabric} &bull; ID #${p.id}</span>
                        </div>
                    </div>
                </td>
                <td class="py-3 px-4 whitespace-nowrap">
                    <div class="flex items-center space-x-1">
                        <span class="text-[10px] text-[#736B63]">Rs.</span>
                        <input type="number" value="${p.priceLKR}" class="price-input w-20 bg-white border border-[#D5CCBE] rounded px-1.5 py-0.5 text-xs font-bold focus:border-[#1A1A1A] outline-none" data-prod-id="${p.id}">
                    </div>
                </td>
                <td class="py-3 px-4">
                    <div class="flex items-center space-x-2 overflow-x-auto py-1">
                        ${sizeInputsHtml}
                    </div>
                </td>
                <td class="py-3 px-4 text-right whitespace-nowrap">
                    <div class="flex items-center justify-end space-x-1.5">
                        <button class="save-prod-btn bg-[#1A1A1A] hover:bg-[#C5A880] text-white px-2.5 py-1.5 rounded-lg transition-colors text-[10px] font-semibold flex items-center space-x-1 cursor-pointer" data-prod-id="${p.id}" title="Save inline stock & price changes">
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
            btn.addEventListener('click', (e) => {
                const prodId = parseInt(e.currentTarget.getAttribute('data-prod-id'), 10);
                const row = e.currentTarget.closest('tr');
                const newPrice = row.querySelector('.price-input').value;

                window.StudioStore.updateProductPrice(prodId, newPrice, Math.round(newPrice / 300));

                row.querySelectorAll('.stock-input').forEach(inp => {
                    const sz = inp.getAttribute('data-size');
                    const val = inp.value;
                    window.StudioStore.updateProductStock(prodId, sz, val);
                });

                window.showToast?.(`Updated pricing and stock for Garment #${prodId}`, 'success');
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
            btn.addEventListener('click', (e) => {
                const prodId = parseInt(e.currentTarget.getAttribute('data-prod-id'), 10);
                const prod = window.StudioStore.getProducts().find(p => p.id === prodId);
                const title = prod ? prod.title : `Garment #${prodId}`;
                if (confirm(`Are you sure you want to remove "${title}" from the store catalog?`)) {
                    window.StudioStore.deleteProduct(prodId);
                    window.showToast?.(`"${title}" has been removed.`, 'success');
                    renderInventoryTable();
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
            modalTitle.textContent = 'Add New Garment';
            formId.value = '';
            formTitle.value = '';
            formFabric.value = 'Linen';
            formPriceLkr.value = '';
            formPriceUsd.value = '';
            formImgUrl.value = '';
            formImgPreview.src = 'https://placehold.co/600x800/EAE5DC/1A1A1A?text=Preview';
            formDesc.value = '';
            formHandfeel.value = '';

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

    // Render Store Settings Form
    function renderSettingsForm() {
        const settings = window.StudioStore.getSettings();
        const bank = settings.bankDetails || window.STUDIO_CONFIG.bankDetails;
        const shipping = settings.shipping || window.STUDIO_CONFIG.shipping;

        document.getElementById('setting-bank-name').value = bank.bankName;
        document.getElementById('setting-account-name').value = bank.accountName;
        document.getElementById('setting-account-number').value = bank.accountNumber;
        document.getElementById('setting-branch').value = bank.branch;
        document.getElementById('setting-whatsapp').value = settings.whatsappNumber || window.STUDIO_CONFIG.whatsappNumber;
        document.getElementById('setting-ship-western').value = shipping.westernProvinceRate;
        document.getElementById('setting-ship-outstation').value = shipping.outstationRate;
        document.getElementById('setting-ship-free').value = shipping.freeShippingThreshold;
    }

    // Setup Admin Event Listeners
    function setupEventListeners() {
        // Trigger from footer or navigation
        document.getElementById('admin-portal-trigger')?.addEventListener('click', authenticate);
        document.getElementById('admin-close')?.addEventListener('click', closeAdminModal);
        document.getElementById('detail-close-btn')?.addEventListener('click', closeOrderDetailModal);

        // Product Modal Triggers
        document.getElementById('admin-prod-close-btn')?.addEventListener('click', closeProductFormModal);
        document.getElementById('admin-prod-cancel-btn')?.addEventListener('click', closeProductFormModal);
        document.getElementById('admin-add-product-btn')?.addEventListener('click', () => {
            openProductFormModal(null);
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
        document.getElementById('admin-product-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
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
                // If editing, preserve existing image
                if (idVal) {
                    const existing = window.StudioStore.getProducts().find(p => p.id === parseInt(idVal, 10));
                    image = existing ? existing.image : 'https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio';
                } else {
                    image = 'https://placehold.co/600x800/EAE5DC/1A1A1A?text=001studio';
                }
            }

            const description = document.getElementById('prod-form-desc').value.trim() || 'Handcrafted by women artisans in Sri Lanka.';
            const handFeel = document.getElementById('prod-form-handfeel').value.trim() || 'Breathable, lightweight tropical drape.';

            // Collect size inventory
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

            if (idVal) {
                window.StudioStore.updateProduct(parseInt(idVal, 10), productData);
                window.showToast?.(`Garment "${title}" updated successfully!`, 'success');
            } else {
                window.StudioStore.createProduct(productData);
                window.showToast?.(`Garment "${title}" added to store!`, 'success');
            }

            closeProductFormModal();
            renderInventoryTable();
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
            downloadAnchor.setAttribute("download", `001studio-backup-${dateStr}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
            window.showToast?.('Store backup downloaded successfully!', 'success');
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
                    window.showToast?.('Store catalog and orders restored successfully!', 'success');
                    renderDashboardMetrics();
                    renderOrdersList();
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
            if (confirm("Reset catalog back to initial factory demo garments? Any custom garments will be removed.")) {
                window.StudioStore.resetDefaultProducts();
                window.showToast?.('Catalog reset to factory demo garments.', 'success');
                renderInventoryTable();
                if (typeof window.renderProducts === 'function') {
                    window.renderProducts();
                }
            }
        });

        // Export Courier CSV
        document.getElementById('admin-export-csv-btn')?.addEventListener('click', () => {
            const orders = window.StudioStore.getOrders();
            if (orders.length === 0) {
                window.showToast?.('No orders to export yet. Place a test order first!', 'info');
                return;
            }

            const headers = [
                "Order Number",
                "Order Date",
                "Customer Name",
                "Phone Number",
                "Email",
                "Delivery Address",
                "District",
                "Payment Method",
                "Items Ordered",
                "Total Amount (LKR)",
                "Order Status",
                "Courier Tracking Code"
            ];

            const csvRows = [headers.join(",")];

            orders.forEach(o => {
                const itemsSummary = (o.items || [])
                    .map(it => `${it.title} (${it.size} x${it.quantity})`)
                    .join(" | ")
                    .replace(/"/g, '""');

                const cleanAddress = (o.deliveryAddress || "").replace(/"/g, '""').replace(/\r?\n/g, ' ');

                const row = [
                    `"${o.orderNumber || ''}"`,
                    `"${new Date(o.createdAt).toLocaleDateString('en-GB')}"`,
                    `"${(o.customerName || '').replace(/"/g, '""')}"`,
                    `"${o.customerPhone || ''}"`,
                    `"${o.customerEmail || ''}"`,
                    `"${cleanAddress}"`,
                    `"${o.district || ''}"`,
                    `"${o.paymentMethod || ''}"`,
                    `"${itemsSummary}"`,
                    `${o.totalAmountLKR || 0}`,
                    `"${o.status || ''}"`,
                    `"${o.courierTrackingNo || ''}"`
                ];
                csvRows.push(row.join(","));
            });

            const csvString = "data:text/csv;charset=utf-8," + encodeURIComponent(csvRows.join("\n"));
            const downloadAnchor = document.createElement('a');
            const dateStr = new Date().toISOString().slice(0, 10);
            downloadAnchor.setAttribute("href", csvString);
            downloadAnchor.setAttribute("download", `001studio-courier-manifest-${dateStr}.csv`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
            window.showToast?.(`Exported ${orders.length} order(s) for courier dispatch!`, 'success');
        });

        // Admin Navigation Tabs (Orders, Inventory, Settings)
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

        // Orders filter buttons
        document.querySelectorAll('.order-filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.order-filter-btn').forEach(b => {
                    b.classList.remove('bg-[#1A1A1A]', 'text-white');
                    b.classList.add('bg-white', 'text-[#736B63]');
                });
                const target = e.currentTarget;
                target.classList.remove('bg-white', 'text-[#736B63]');
                target.classList.add('bg-[#1A1A1A]', 'text-white');

                renderOrdersList(target.getAttribute('data-filter'));
            });
        });

        // Detail Modal Actions
        document.getElementById('detail-verify-slip-btn')?.addEventListener('click', () => {
            if (!selectedOrderForModal) return;
            window.StudioStore.updateOrderStatus(selectedOrderForModal.id, 'Payment Verified (Slip Approved)');
            window.showToast?.('Payment verified successfully!', 'success');
            closeOrderDetailModal();
            renderDashboardMetrics();
            renderOrdersList();
        });

        document.getElementById('detail-dispatch-btn')?.addEventListener('click', () => {
            if (!selectedOrderForModal) return;
            const tracking = document.getElementById('detail-courier-input').value.trim();
            if (!tracking) {
                window.showToast?.('Please enter a courier tracking number (e.g. Prompt/Domex #)', 'error');
                return;
            }
            window.StudioStore.updateOrderStatus(selectedOrderForModal.id, 'Dispatched', tracking);
            window.showToast?.(`Order marked as Dispatched with tracking #${tracking}!`, 'success');
            closeOrderDetailModal();
            renderDashboardMetrics();
            renderOrdersList();
        });

        document.getElementById('detail-complete-btn')?.addEventListener('click', () => {
            if (!selectedOrderForModal) return;
            window.StudioStore.updateOrderStatus(selectedOrderForModal.id, 'Delivered & Completed');
            window.showToast?.('Order marked as Completed!', 'success');
            closeOrderDetailModal();
            renderDashboardMetrics();
            renderOrdersList();
        });

        // Save Settings Form
        document.getElementById('admin-settings-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const newSettings = {
                bankDetails: {
                    bankName: document.getElementById('setting-bank-name').value.trim(),
                    accountName: document.getElementById('setting-account-name').value.trim(),
                    accountNumber: document.getElementById('setting-account-number').value.trim(),
                    branch: document.getElementById('setting-branch').value.trim()
                },
                shipping: {
                    westernProvinceRate: parseFloat(document.getElementById('setting-ship-western').value),
                    localRate: 350,
                    atelierLocalRate: 350,
                    kurunegalaLocalRate: 350,
                    outstationRate: parseFloat(document.getElementById('setting-ship-outstation').value),
                    freeShippingThreshold: parseFloat(document.getElementById('setting-ship-free').value)
                },
                whatsappNumber: document.getElementById('setting-whatsapp').value.trim()
            };

            window.StudioStore.saveSettings(newSettings);
            window.showToast?.('Store bank details and shipping rates updated successfully!', 'success');
        });
    }

    return {
        init,
        open: authenticate,
        authenticate
    };
})();
