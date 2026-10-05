/**
 * 001studio | Checkout Engine & Order Handlers
 * Supports Sri Lanka Districts, Dynamic Courier Fees, COD, and Bank Transfer Slip Uploads.
 */

window.StudioCheckout = (function () {
    let currentBankSlipDataUrl = null;

    // Initialize checkout modal listeners and dynamic district dropdown
    function init() {
        populateDistricts();
        setupEventListeners();
        renderBankDetails();
    }

    // Populate Sri Lanka Districts in dropdown
    function populateDistricts() {
        const select = document.getElementById('checkout-district');
        if (!select) return;

        select.innerHTML = '<option value="" disabled selected>Select Your Delivery District...</option>';

        // Group districts by zone/province
        const districts = window.STUDIO_CONFIG.districts;
        districts.forEach(d => {
            const opt = document.createElement('option');
            opt.value = d.name;
            opt.textContent = `${d.name} (${d.province})`;
            opt.setAttribute('data-zone', d.zone);
            select.appendChild(opt);
        });
    }

    // Render Bank Account details into checkout display
    function renderBankDetails() {
        const settings = window.StudioStore.getSettings();
        const bank = settings.bankDetails || window.STUDIO_CONFIG.bankDetails;

        const container = document.getElementById('checkout-bank-details');
        if (!container) return;

        container.innerHTML = `
            <div class="bg-white/80 backdrop-blur-sm p-4 rounded-2xl border border-[#D5CCBE] space-y-2 text-xs">
                <div class="flex items-center justify-between pb-2 border-b border-[#EAE5DC]">
                    <span class="font-bold text-[#1A1A1A]">${bank.bankName}</span>
                    <span class="bg-[#EAE5DC] text-[#1A1A1A] text-[10px] font-semibold px-2 py-0.5 rounded-md">Direct Deposit</span>
                </div>
                <div class="grid grid-cols-2 gap-2 text-[#736B63]">
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Account Name</span>
                        <strong class="text-[#1A1A1A]">${bank.accountName}</strong>
                    </div>
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Account Number</span>
                        <strong class="text-[#1A1A1A] font-mono tracking-wider">${bank.accountNumber}</strong>
                    </div>
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Branch</span>
                        <strong class="text-[#1A1A1A]">${bank.branch}</strong>
                    </div>
                    <div>
                        <span class="block text-[10px] uppercase tracking-wider">Reference Note</span>
                        <strong class="text-[#C5A880]">Your Full Name</strong>
                    </div>
                </div>
            </div>
        `;
    }

    // Calculate courier shipping fee based on selected district and subtotal
    function calculateShippingFee(subtotalLKR) {
        const settings = window.StudioStore.getSettings();
        const shipping = settings.shipping || window.STUDIO_CONFIG.shipping;

        // Free shipping eligibility
        if (subtotalLKR >= shipping.freeShippingThreshold) {
            return 0;
        }

        const districtSelect = document.getElementById('checkout-district');
        if (!districtSelect || !districtSelect.value) {
            return shipping.westernProvinceRate; // default preview
        }

        const selectedOpt = districtSelect.options[districtSelect.selectedIndex];
        const zone = selectedOpt ? selectedOpt.getAttribute('data-zone') : 'western';

        if (zone === 'western') {
            return shipping.westernProvinceRate || 350;
        } else if (zone === 'local' || zone === 'kurunegala') {
            return shipping.localRate || shipping.kurunegalaLocalRate || 350;
        } else {
            return shipping.outstationRate || 450;
        }
    }

    // Refresh Checkout Summary (Items list, subtotal, shipping fee, grand total)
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
            const lineTotal = item.priceLKR * item.quantity;
            subtotalLKR += lineTotal;

            const row = document.createElement('div');
            row.className = 'flex items-center space-x-3 py-2 border-b border-[#EAE5DC]/60 last:border-b-0 text-xs';
            row.innerHTML = `
                <img src="${item.image}" alt="${item.title}" class="w-10 h-12 object-cover rounded-lg bg-[#EAE5DC]">
                <div class="flex-1">
                    <h5 class="font-medium text-[#1A1A1A] line-clamp-1">${item.title}</h5>
                    <p class="text-[10px] text-[#736B63]">Size: <strong class="text-[#1A1A1A]">${item.size}</strong> &times; ${item.quantity}</p>
                </div>
                <div class="font-semibold text-[#1A1A1A] whitespace-nowrap">Rs. ${lineTotal.toLocaleString()}</div>
            `;
            itemsList.appendChild(row);
        });

        const shippingFee = calculateShippingFee(subtotalLKR);
        const grandTotal = subtotalLKR + shippingFee;

        subtotalEl.textContent = `Rs. ${subtotalLKR.toLocaleString()}`;
        if (shippingFee === 0) {
            shippingEl.innerHTML = `<span class="text-emerald-700 font-bold uppercase tracking-wider text-[11px] bg-emerald-50 px-2 py-0.5 rounded-full">FREE (Over Rs. 15,000)</span>`;
        } else {
            shippingEl.textContent = `Rs. ${shippingFee.toLocaleString()}`;
        }
        totalEl.textContent = `Rs. ${grandTotal.toLocaleString()}`;
    }

    // Open Checkout Modal
    function openCheckoutModal() {
        const cart = window.StudioStore.getCart();
        if (cart.length === 0) {
            window.showToast?.('Your shopping bag is empty!', 'error');
            return;
        }

        // Close cart drawer first
        if (typeof window.closeCartDrawer === 'function') {
            window.closeCartDrawer();
        }

        updateCheckoutSummary();
        renderBankDetails();

        const modal = document.getElementById('checkout-modal');
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.checkout-panel').classList.remove('scale-95');
        }, 10);
    }

    // Close Checkout Modal
    function closeCheckoutModal() {
        const modal = document.getElementById('checkout-modal');
        modal.classList.add('opacity-0');
        modal.querySelector('.checkout-panel').classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }

    // Open Order Confirmation Modal
    function openOrderSuccessModal(order) {
        const modal = document.getElementById('order-success-modal');
        if (!modal) return;

        document.getElementById('success-order-number').textContent = order.orderNumber;
        document.getElementById('success-order-date').textContent = new Date(order.createdAt).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        document.getElementById('success-customer-name').textContent = order.customerName;
        document.getElementById('success-customer-phone').textContent = order.customerPhone;
        document.getElementById('success-delivery-address').textContent = `${order.deliveryAddress}, ${order.district}`;
        document.getElementById('success-payment-method').textContent = order.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : 'Direct Bank Deposit';
        document.getElementById('success-order-total').textContent = `Rs. ${order.totalAmountLKR.toLocaleString()}`;

        // Payment status badge
        const badge = document.getElementById('success-status-badge');
        if (order.paymentMethod === 'COD') {
            badge.className = 'px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 flex items-center space-x-1.5';
            badge.innerHTML = '<i class="fa-solid fa-truck"></i><span>COD - Pending Courier Dispatch</span>';
        } else {
            badge.className = 'px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 flex items-center space-x-1.5';
            badge.innerHTML = '<i class="fa-solid fa-receipt"></i><span>Slip Submitted - Awaiting Verification</span>';
        }

        // WhatsApp direct link setup
        const whatsappBtn = document.getElementById('success-whatsapp-btn');
        const settings = window.StudioStore.getSettings();
        const waNum = settings.whatsappNumber || window.STUDIO_CONFIG.whatsappNumber;
        const msg = encodeURIComponent(`Hi 001studio Atelier! I just placed order ${order.orderNumber} for Rs. ${order.totalAmountLKR.toLocaleString()} (${order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'}). Customer: ${order.customerName}.`);
        whatsappBtn.href = `https://wa.me/${waNum}?text=${msg}`;

        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('.success-panel').classList.remove('scale-95');
        }, 10);
    }

    function closeOrderSuccessModal() {
        const modal = document.getElementById('order-success-modal');
        modal.classList.add('opacity-0');
        modal.querySelector('.success-panel').classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }

    // Setup event listeners for forms, payment toggles, file uploads
    function setupEventListeners() {
        // District change -> recalculate shipping
        const districtSelect = document.getElementById('checkout-district');
        if (districtSelect) {
            districtSelect.addEventListener('change', updateCheckoutSummary);
        }

        // Payment Method Switcher (COD vs Bank Transfer)
        const paymentRadios = document.querySelectorAll('input[name="payment-method"]');
        const bankSection = document.getElementById('bank-transfer-section');
        const submitBtnText = document.getElementById('checkout-submit-btn-text');

        paymentRadios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                const method = e.target.value;
                if (method === 'BANK_TRANSFER') {
                    bankSection.classList.remove('hidden');
                    submitBtnText.textContent = 'Confirm Bank Deposit Order';
                } else {
                    bankSection.classList.add('hidden');
                    submitBtnText.textContent = 'Place Order (Cash on Delivery)';
                }
            });
        });

        // Bank slip file upload handler & preview
        const slipInput = document.getElementById('bank-slip-input');
        const slipPreview = document.getElementById('bank-slip-preview');
        const slipPreviewImg = document.getElementById('bank-slip-preview-img');
        const removeSlipBtn = document.getElementById('remove-slip-btn');

        if (slipInput) {
            slipInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;

                if (file.size > 5 * 1024 * 1024) {
                    window.showToast?.('File size exceeds 5MB limit. Please upload a smaller image.', 'error');
                    slipInput.value = '';
                    return;
                }

                const reader = new FileReader();
                reader.onload = function (event) {
                    currentBankSlipDataUrl = event.target.result;
                    slipPreviewImg.src = currentBankSlipDataUrl;
                    slipPreview.classList.remove('hidden');
                };
                reader.readAsDataURL(file);
            });
        }

        if (removeSlipBtn) {
            removeSlipBtn.addEventListener('click', () => {
                currentBankSlipDataUrl = null;
                slipInput.value = '';
                slipPreview.classList.add('hidden');
            });
        }

        // Checkout Form Submit Handler
        const checkoutForm = document.getElementById('checkout-form');
        if (checkoutForm) {
            checkoutForm.addEventListener('submit', handleCheckoutSubmit);
        }

        // Modal Close Buttons
        document.getElementById('checkout-close')?.addEventListener('click', closeCheckoutModal);
        document.getElementById('checkout-cancel-btn')?.addEventListener('click', closeCheckoutModal);
        document.getElementById('success-continue-btn')?.addEventListener('click', closeOrderSuccessModal);
        document.getElementById('success-close')?.addEventListener('click', closeOrderSuccessModal);

        // Print Receipt Button
        document.getElementById('success-print-btn')?.addEventListener('click', () => {
            window.print();
        });
    }

    // Handle Order Submission
    function handleCheckoutSubmit(e) {
        e.preventDefault();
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
        const notes = document.getElementById('checkout-notes').value.trim();
        const paymentMethod = document.querySelector('input[name="payment-method"]:checked').value;
        const bankRef = document.getElementById('bank-ref-no')?.value.trim() || '';

        // Validate Sri Lankan Phone (Must contain at least 9-10 digits)
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        if (cleanPhone.length < 9 || cleanPhone.length > 12) {
            window.showToast?.('Please enter a valid Sri Lankan mobile number (e.g. 077 123 4567)', 'error');
            document.getElementById('checkout-phone').focus();
            return;
        }

        if (!district) {
            window.showToast?.('Please select your delivery district', 'error');
            document.getElementById('checkout-district').focus();
            return;
        }

        // If Bank Transfer, verify that either a slip is uploaded or a reference number is given
        if (paymentMethod === 'BANK_TRANSFER' && !currentBankSlipDataUrl && !bankRef) {
            window.showToast?.('Please upload your bank deposit slip or provide the transaction reference number', 'error');
            return;
        }

        // Calculate Totals
        let subtotalLKR = cart.reduce((acc, item) => acc + (item.priceLKR * item.quantity), 0);
        let shippingFeeLKR = calculateShippingFee(subtotalLKR);
        let grandTotalLKR = subtotalLKR + shippingFeeLKR;

        // Show loading state
        const submitBtn = document.getElementById('checkout-submit-btn');
        submitBtn.disabled = true;
        submitBtn.classList.add('opacity-75', 'cursor-not-allowed');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin mr-2"></i> Confirming Order...`;

        setTimeout(() => {
            const order = window.StudioStore.createOrder({
                customerName: name,
                customerEmail: email,
                customerPhone: phone,
                deliveryAddress: address,
                district: district,
                deliveryNotes: notes,
                paymentMethod: paymentMethod,
                bankReferenceNo: bankRef,
                bankSlipUrl: currentBankSlipDataUrl || null,
                items: cart,
                subtotalLKR: subtotalLKR,
                shippingFeeLKR: shippingFeeLKR,
                totalAmountLKR: grandTotalLKR
            });

            // Reset form & UI
            submitBtn.disabled = false;
            submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
            submitBtn.innerHTML = originalText;
            document.getElementById('checkout-form').reset();
            currentBankSlipDataUrl = null;
            document.getElementById('bank-slip-preview')?.classList.add('hidden');

            closeCheckoutModal();
            openOrderSuccessModal(order);

            // Re-render bag badge
            if (typeof window.renderCart === 'function') {
                window.renderCart();
            }

            window.showToast?.(`Order ${order.orderNumber} placed successfully!`, 'success');
        }, 1000);
    }

    return {
        init,
        openCheckout: openCheckoutModal,
        closeCheckout: closeCheckoutModal,
        updateSummary: updateCheckoutSummary
    };
})();
