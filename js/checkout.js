/**
 * 001studio | Server-Authoritative Checkout Engine
 * Submits only IDs, sizes, quantities, and customer details to /api/create-order.php.
 * Supports PayHere (Card/Wallets), Cash on Delivery (COD), and Bank Transfer.
 */

window.StudioCheckout = (function () {
    let currentBankSlipDataUrl = null;
    let isSubmitting = false;

    function esc(val) {
        return window.StudioStore?.escapeHtml ? window.StudioStore.escapeHtml(val) : String(val ?? '');
    }

    function init() {
        populateDistricts();
        setupEventListeners();
        renderBankDetails();

        window.addEventListener('studio:settings-updated', () => {
            renderBankDetails();
            updateCheckoutSummary();
        });
    }

    function populateDistricts() {
        const select = document.getElementById('checkout-district');
        if (!select) return;

        select.innerHTML = '<option value="" disabled selected>Select Your Delivery District...</option>';
        const districts = window.STUDIO_CONFIG?.districts || [];
        districts.forEach(d => {
            const opt = document.createElement('option');
            opt.value = d.name;
            opt.textContent = `${d.name} (${d.province})`;
            opt.setAttribute('data-zone', d.zone);
            select.appendChild(opt);
        });
    }

    function renderBankDetails() {
        const settings = window.StudioStore.getSettings();
        const bank = settings.bankDetails || window.STUDIO_CONFIG.bankDetails;
        const container = document.getElementById('checkout-bank-details');
        if (!container) return;

        container.innerHTML = `
            <div class="bg-white/80 backdrop-blur-sm p-4 rounded-2xl border border-[#D5CCBE] space-y-2 text-xs">
                <div class="flex items-center justify-between pb-2 border-b border-[#EAE5DC]">
                    <span class="font-bold text-[#1A1A1A]">${esc(bank.bankName)}</span>
                    <span class="bg-[#EAE5DC] text-[#1A1A1A] text-[10px] font-semibold px-2 py-0.5 rounded-md">Direct Deposit</span>
                </div>
                <div class="grid grid-cols-2 gap-2 text-[#736B63]">
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Account Name</span>
                        <strong class="text-[#1A1A1A]">${esc(bank.accountName)}</strong>
                    </div>
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Account Number</span>
                        <strong class="text-[#1A1A1A] font-mono tracking-wider">${esc(bank.accountNumber)}</strong>
                    </div>
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Branch</span>
                        <strong class="text-[#1A1A1A]">${esc(bank.branch)}</strong>
                    </div>
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Reference Note</span>
                        <strong class="text-[#C5A880]">Your Full Name</strong>
                    </div>
                </div>
            </div>
        `;
    }

    function calculateShippingFee(subtotalLKR) {
        const settings = window.StudioStore.getSettings();
        const shipping = settings.shipping || window.STUDIO_CONFIG.shipping;

        if (subtotalLKR >= (shipping.freeShippingThreshold || 15000)) {
            return 0;
        }

        const districtSelect = document.getElementById('checkout-district');
        if (!districtSelect || !districtSelect.value) {
            return shipping.westernProvinceRate || 350;
        }

        const selectedOpt = districtSelect.options[districtSelect.selectedIndex];
        const zone = selectedOpt ? selectedOpt.getAttribute('data-zone') : 'western';

        if (zone === 'western') {
            return shipping.westernProvinceRate || 350;
        }
        return shipping.outstationRate || 450;
    }

    function updateCheckoutSummary() {
        const cart = window.StudioStore.getCart();
        const itemsList = document.getElementById('checkout-summary-items');
        const subtotalEl = document.getElementById('checkout-summary-subtotal');
        const shippingEl = document.getElementById('checkout-summary-shipping');
        const totalEl = document.getElementById('checkout-summary-total');

        if (!itemsList) return;

        itemsList.innerHTML = '';
        let subtotalLKR = 0;

        cart.forEach(item => {
            const lineTotal = Number(item.priceLKR) * Number(item.quantity);
            subtotalLKR += lineTotal;

            const row = document.createElement('div');
            row.className = 'flex items-center space-x-3 py-2 border-b border-[#EAE5DC]/60 last:border-b-0 text-xs';
            row.innerHTML = `
                <img src="${esc(item.image)}" alt="${esc(item.title)}" class="w-10 h-12 object-cover rounded-lg bg-[#EAE5DC]">
                <div class="flex-1">
                    <h5 class="font-medium text-[#1A1A1A] line-clamp-1">${esc(item.title)}</h5>
                    <p class="text-[10px] text-[#736B63]">Size: <strong class="text-[#1A1A1A]">${esc(item.size)}</strong> &times; ${Number(item.quantity)}</p>
                </div>
                <div class="font-semibold text-[#1A1A1A] whitespace-nowrap">Rs. ${lineTotal.toLocaleString()}</div>
            `;
            itemsList.appendChild(row);
        });

        const shippingFee = calculateShippingFee(subtotalLKR);
        const grandTotal = subtotalLKR + shippingFee;

        if (subtotalEl) subtotalEl.textContent = `Rs. ${subtotalLKR.toLocaleString()}`;
        if (shippingEl) {
            if (shippingFee === 0) {
                shippingEl.innerHTML = `<span class="text-emerald-700 font-bold uppercase tracking-wider text-[11px] bg-emerald-50 px-2 py-0.5 rounded-full">FREE (Over Rs. 15,000)</span>`;
            } else {
                shippingEl.textContent = `Rs. ${shippingFee.toLocaleString()}`;
            }
        }
        if (totalEl) totalEl.textContent = `Rs. ${grandTotal.toLocaleString()}`;
    }

    function openCheckoutModal() {
        const cart = window.StudioStore.getCart();
        if (cart.length === 0) {
            window.showToast?.('Your shopping bag is empty!', 'error');
            return;
        }

        if (typeof window.closeCartDrawer === 'function') {
            window.closeCartDrawer();
        }

        updateCheckoutSummary();
        renderBankDetails();

        const modal = document.getElementById('checkout-modal');
        if (!modal) return;
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.checkout-panel')?.classList.remove('scale-95');
        }, 10);
    }

    function closeCheckoutModal() {
        const modal = document.getElementById('checkout-modal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        modal.querySelector('.checkout-panel')?.classList.add('scale-95');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }

    function submitGatewayForm(payment) {
        if (payment.type === 'redirect' && payment.url) {
            window.location.href = payment.url;
            return;
        }
        if (payment.type === 'form' && payment.action && payment.fields) {
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = payment.action;
            form.style.display = 'none';

            Object.entries(payment.fields).forEach(([key, val]) => {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = key;
                input.value = String(val ?? '');
                form.appendChild(input);
            });

            document.body.appendChild(form);
            form.submit();
        }
    }

    function openOrderSuccessModal(order) {
        const modal = document.getElementById('order-success-modal');
        if (!modal) return;

        document.getElementById('success-order-number').textContent = order.orderNo;
        document.getElementById('success-order-date').textContent = new Date().toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        document.getElementById('success-customer-name').textContent = order.customerName;
        document.getElementById('success-customer-phone').textContent = order.customerPhone;
        document.getElementById('success-delivery-address').textContent = `${order.deliveryAddress}, ${order.district}`;
        document.getElementById('success-payment-method').textContent =
            order.method === 'cod' ? 'Cash on Delivery (COD)' : 'Direct Bank Deposit';
        document.getElementById('success-order-total').textContent = `Rs. ${Number(order.totalLKR).toLocaleString()}`;

        const trackLink = document.getElementById('success-track-link');
        if (trackLink) {
            trackLink.href = `order.html?id=${encodeURIComponent(order.orderId)}`;
        }

        const badge = document.getElementById('success-status-badge');
        if (badge) {
            if (order.method === 'cod') {
                badge.className = 'px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 inline-flex items-center space-x-1.5';
                badge.innerHTML = '<i class="fa-solid fa-truck"></i><span>COD - Confirmed for Dispatch</span>';
            } else {
                badge.className = 'px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 inline-flex items-center space-x-1.5';
                badge.innerHTML = '<i class="fa-solid fa-receipt"></i><span>Bank Transfer - Awaiting Verification</span>';
            }
        }

        const whatsappBtn = document.getElementById('success-whatsapp-btn');
        if (whatsappBtn) {
            const settings = window.StudioStore.getSettings();
            const waNum = (settings.whatsappNumber || window.STUDIO_CONFIG.whatsappNumber).replace(/[^0-9]/g, '');
            const msg = encodeURIComponent(
                `Hi 001studio Atelier! I placed order ${order.orderNo} for Rs. ${Number(order.totalLKR).toLocaleString()} (${order.method === 'cod' ? 'Cash on Delivery' : 'Bank Transfer'}). Name: ${order.customerName}.`
            );
            whatsappBtn.href = `https://wa.me/${waNum}?text=${msg}`;
        }

        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.success-panel')?.classList.remove('scale-95');
        }, 10);
    }

    function closeOrderSuccessModal() {
        const modal = document.getElementById('order-success-modal');
        if (!modal) return;
        modal.classList.add('opacity-0');
        modal.querySelector('.success-panel')?.classList.add('scale-95');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }

    function updatePaymentMethodUI(method) {
        const bankSection = document.getElementById('bank-transfer-section');
        const submitBtnText = document.getElementById('checkout-submit-btn-text');
        if (bankSection) {
            bankSection.classList.toggle('hidden', method !== 'bank_transfer');
        }
        if (submitBtnText) {
            if (method === 'card') {
                submitBtnText.textContent = 'Pay Securely with PayHere';
            } else if (method === 'bank_transfer') {
                submitBtnText.textContent = 'Confirm Bank Deposit Order';
            } else {
                submitBtnText.textContent = 'Place Order (Cash on Delivery)';
            }
        }
    }

    function setupEventListeners() {
        document.getElementById('checkout-district')?.addEventListener('change', updateCheckoutSummary);

        document.querySelectorAll('input[name="payment-method"]').forEach(radio => {
            radio.addEventListener('change', (e) => updatePaymentMethodUI(e.target.value));
        });

        const slipInput = document.getElementById('bank-slip-input');
        const slipPreview = document.getElementById('bank-slip-preview');
        const slipPreviewImg = document.getElementById('bank-slip-preview-img');
        const removeSlipBtn = document.getElementById('remove-slip-btn');

        if (slipInput) {
            slipInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) {
                    window.showToast?.('File size exceeds 5MB limit.', 'error');
                    slipInput.value = '';
                    return;
                }
                const reader = new FileReader();
                reader.onload = (event) => {
                    currentBankSlipDataUrl = event.target.result;
                    if (slipPreviewImg && file.type.startsWith('image/')) {
                        slipPreviewImg.src = currentBankSlipDataUrl;
                        slipPreviewImg.classList.remove('hidden');
                    } else if (slipPreviewImg) {
                        slipPreviewImg.classList.add('hidden');
                    }
                    slipPreview?.classList.remove('hidden');
                };
                reader.readAsDataURL(file);
            });
        }

        if (removeSlipBtn) {
            removeSlipBtn.addEventListener('click', () => {
                currentBankSlipDataUrl = null;
                if (slipInput) slipInput.value = '';
                slipPreview?.classList.add('hidden');
            });
        }

        document.getElementById('checkout-form')?.addEventListener('submit', handleCheckoutSubmit);
        document.getElementById('checkout-close')?.addEventListener('click', closeCheckoutModal);
        document.getElementById('checkout-cancel-btn')?.addEventListener('click', closeCheckoutModal);
        document.getElementById('success-continue-btn')?.addEventListener('click', closeOrderSuccessModal);
        document.getElementById('success-close')?.addEventListener('click', closeOrderSuccessModal);
        document.getElementById('success-print-btn')?.addEventListener('click', () => window.print());
    }

    async function handleCheckoutSubmit(e) {
        e.preventDefault();
        if (isSubmitting) return;

        const cart = window.StudioStore.getCart();
        if (cart.length === 0) {
            window.showToast?.('Your shopping bag is empty!', 'error');
            return;
        }

        const name = document.getElementById('checkout-name').value.trim();
        const email = document.getElementById('checkout-email').value.trim();
        const phone = document.getElementById('checkout-phone').value.trim();
        const address = document.getElementById('checkout-address').value.trim();
        const district = document.getElementById('checkout-district').value;
        const notes = document.getElementById('checkout-notes')?.value.trim() || '';
        const honeypot = document.getElementById('checkout-website')?.value.trim() || '';
        const method = document.querySelector('input[name="payment-method"]:checked')?.value || 'cod';
        const bankRef = document.getElementById('bank-ref-no')?.value.trim() || '';

        const cleanPhone = phone.replace(/[^0-9]/g, '');
        if (cleanPhone.length < 9 || cleanPhone.length > 15) {
            window.showToast?.('Please enter a valid Sri Lankan mobile number (e.g. 077 123 4567)', 'error');
            document.getElementById('checkout-phone').focus();
            return;
        }
        if (!district) {
            window.showToast?.('Please select your delivery district', 'error');
            document.getElementById('checkout-district').focus();
            return;
        }
        if (method === 'bank_transfer' && !currentBankSlipDataUrl && !bankRef) {
            window.showToast?.('Please upload your bank deposit slip or provide a reference number', 'error');
            return;
        }

        const submitBtn = document.getElementById('checkout-submit-btn');
        isSubmitting = true;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.classList.add('opacity-75', 'cursor-not-allowed');
        }
        const btnText = document.getElementById('checkout-submit-btn-text');
        const prevBtnText = btnText ? btnText.textContent : '';
        if (btnText) btnText.textContent = 'Processing Order...';

        try {
            const payload = {
                items: cart.map(item => ({
                    productId: Number(item.id),
                    size: item.size,
                    qty: Number(item.quantity)
                })),
                customer: { name, email, phone, address, notes },
                district,
                method,
                bankRef,
                bankSlipDataUrl: method === 'bank_transfer' ? currentBankSlipDataUrl : '',
                website: honeypot
            };

            const res = await window.StudioStore.apiFetch('api/create-order.php', {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            window.StudioStore.clearCart();
            if (typeof window.renderCart === 'function') {
                window.renderCart();
            }

            if (res.payment && (res.payment.type === 'form' || res.payment.type === 'redirect')) {
                window.showToast?.('Redirecting to secure payment gateway...', 'success');
                submitGatewayForm(res.payment);
                return;
            }

            document.getElementById('checkout-form')?.reset();
            currentBankSlipDataUrl = null;
            document.getElementById('bank-slip-preview')?.classList.add('hidden');
            updatePaymentMethodUI('cod');

            closeCheckoutModal();
            openOrderSuccessModal({
                orderId: res.orderId,
                orderNo: res.orderNo,
                totalLKR: res.totalLKR,
                method,
                customerName: name,
                customerPhone: phone,
                deliveryAddress: address,
                district
            });

            window.StudioStore.syncProductsFromServer();
            window.showToast?.(`Order ${res.orderNo} placed successfully!`, 'success');
        } catch (err) {
            window.showToast?.(err.message || 'Unable to place order. Please try again.', 'error');
            if (err.status === 409) {
                window.StudioStore.syncProductsFromServer();
            }
        } finally {
            isSubmitting = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
            }
            if (btnText) btnText.textContent = prevBtnText;
        }
    }

    return {
        init,
        openCheckout: openCheckoutModal,
        closeCheckout: closeCheckoutModal,
        updateSummary: updateCheckoutSummary
    };
})();
