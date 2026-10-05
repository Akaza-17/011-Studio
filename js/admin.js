/**
 * 001studio | Admin Management Portal
 * Order Fulfillment, Bank Slip Reviewer, Inventory & Settings Management.
 */

window.StudioAdmin = (function () {
    let isAuthenticated = false;
    let selectedOrderForModal = null;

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

        document.getElementById('metric-total-orders').textContent = totalOrders;
        document.getElementById('metric-pending-slips').textContent = pendingSlips;
        document.getElementById('metric-pending-cod').textContent = pendingCod;
        document.getElementById('metric-total-sales').textContent = `Rs. ${totalSalesLKR.toLocaleString()}`;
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
                    <button class="view-order-btn bg-[#1A1A1A] hover:bg-[#C5A880] text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-colors" data-id="${order.id}">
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
                    <img src="${it.image}" alt="${it.title}" class="w-10 h-12 object-cover rounded-lg bg-[#EAE5DC]">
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

    // Render Inventory Table
    function renderInventoryTable() {
        const products = window.StudioStore.getProducts();
        const tbody = document.getElementById('admin-inventory-tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        products.forEach(p => {
            const tr = document.createElement('tr');
            tr.className = 'border-b border-[#EAE5DC] text-xs hover:bg-[#F9F7F5]';
            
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
                        <img src="${p.image}" class="w-10 h-12 object-cover rounded-lg bg-[#EAE5DC]" alt="${p.title}">
                        <div>
                            <strong class="text-[#1A1A1A]">${p.title}</strong>
                            <span class="block text-[10px] text-[#736B63]">${p.fabric}</span>
                        </div>
                    </div>
                </td>
                <td class="py-3 px-4">
                    <div class="flex items-center space-x-1">
                        <span class="text-[10px] text-[#736B63]">Rs.</span>
                        <input type="number" value="${p.priceLKR}" class="price-input w-20 bg-white border border-[#D5CCBE] rounded px-1.5 py-0.5 text-xs font-bold" data-prod-id="${p.id}">
                    </div>
                </td>
                <td class="py-3 px-4">
                    <div class="flex items-center space-x-2">
                        ${sizeInputsHtml}
                    </div>
                </td>
                <td class="py-3 px-4 text-right">
                    <button class="save-prod-btn bg-[#1A1A1A] text-white px-3 py-1.5 rounded-lg hover:bg-[#C5A880] transition-colors text-[10px] font-semibold" data-prod-id="${p.id}">
                        Save
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Bind product stock / price save
        tbody.querySelectorAll('.save-prod-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const prodId = parseInt(e.currentTarget.getAttribute('data-prod-id'));
                const row = e.currentTarget.closest('tr');
                const newPrice = row.querySelector('.price-input').value;

                // Save price
                window.StudioStore.updateProductPrice(prodId, newPrice, Math.round(newPrice / 300));

                // Save stock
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
        open: openAdminModal
    };
})();
