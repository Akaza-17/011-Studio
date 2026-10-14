/**
 * 001studio | Configuration & Settings
 * Dual-Mode: Works instantly via LocalStorage, switches to Supabase Cloud when credentials are added.
 */

window.STUDIO_CONFIG = {
    // Brand Info
    brandName: "001studio",
    brandSubtitle: "Affordable Luxury Fashion Sri Lanka",
    atelierLocation: "001studio Design Atelier, Sri Lanka",
    whatsappNumber: "94770000000", // Format: country code + number without plus (e.g. 94771234567)
    conciergeEmail: "concierge@001studio.lk",

    // Default Bank Account Details (Easily editable via Admin Portal)
    bankDetails: {
        bankName: "Commercial Bank of Ceylon PLC",
        accountName: "001studio (Pvt) Ltd",
        accountNumber: "1000-8492-3810",
        branch: "City Branch, Sri Lanka",
        branchCode: "001",
        swiftCode: "CCEYLKX"
    },

    // Standard Sri Lanka Courier Shipping Rates (LKR)
    shipping: {
        westernProvinceRate: 350,   // Colombo, Gampaha, Kalutara
        localRate: 350,             // Local Standard Rate
        kurunegalaLocalRate: 350,   // Backwards-compatible alias
        outstationRate: 450,        // All other districts
        freeShippingThreshold: 15000 // Free delivery on orders over Rs. 15,000
    },

    // Sri Lanka Districts categorized by shipping zone
    districts: [
        { name: "Colombo", zone: "western", province: "Western Province" },
        { name: "Gampaha", zone: "western", province: "Western Province" },
        { name: "Kalutara", zone: "western", province: "Western Province" },
        { name: "Kurunegala", zone: "outstation", province: "North Western Province" },
        { name: "Kandy", zone: "outstation", province: "Central Province" },
        { name: "Matale", zone: "outstation", province: "Central Province" },
        { name: "Nuwara Eliya", zone: "outstation", province: "Central Province" },
        { name: "Galle", zone: "outstation", province: "Southern Province" },
        { name: "Matara", zone: "outstation", province: "Southern Province" },
        { name: "Hambantota", zone: "outstation", province: "Southern Province" },
        { name: "Puttalam", zone: "outstation", province: "North Western Province" },
        { name: "Anuradhapura", zone: "outstation", province: "North Central Province" },
        { name: "Polonnaruwa", zone: "outstation", province: "North Central Province" },
        { name: "Badulla", zone: "outstation", province: "Uva Province" },
        { name: "Monaragala", zone: "outstation", province: "Uva Province" },
        { name: "Ratnapura", zone: "outstation", province: "Sabaragamuwa Province" },
        { name: "Kegalle", zone: "outstation", province: "Sabaragamuwa Province" },
        { name: "Jaffna", zone: "outstation", province: "Northern Province" },
        { name: "Kilinochchi", zone: "outstation", province: "Northern Province" },
        { name: "Mannar", zone: "outstation", province: "Northern Province" },
        { name: "Vavuniya", zone: "outstation", province: "Northern Province" },
        { name: "Mullaitivu", zone: "outstation", province: "Northern Province" },
        { name: "Batticaloa", zone: "outstation", province: "Eastern Province" },
        { name: "Ampara", zone: "outstation", province: "Eastern Province" },
        { name: "Trincomalee", zone: "outstation", province: "Eastern Province" }
    ],

    // Optional Supabase Cloud Credentials (leave empty for instant LocalStorage mode)
    supabase: {
        url: "",      // e.g. "https://xyzcompany.supabase.co"
        anonKey: ""   // e.g. "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    },

    // Admin Passkey for internal store dashboard
    adminPasskey: "Studio001@"
};
