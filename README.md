# 001studio | Affordable Luxury Fashion Sri Lanka

A luxury minimalist e-commerce storefront for Sri Lankan fashion, featuring **Cash on Delivery (COD)**, **Direct Bank Deposit (Slip Upload)**, an automated **Order Fulfillment & Admin Dashboard**, and Sri Lankan district-based courier fee calculation.

---

## Key Features

1. **Luxury Fashion Catalog**: Responsive showcase with fabric filters (Linen, Cotton, Poly), size picker (XS to 3XL), multi-currency toggle (LKR & USD), and modal quick view.
2. **Persistent Shopping Bag**: Retains chosen items across page reloads via `localStorage`.
3. **Sri Lanka Express Checkout**:
   - **District Selector**: All 25 Sri Lankan districts with automated courier delivery tiers (Western Province Rs. 350, Local Rs. 350, Outstation Rs. 450, Free over Rs. 15,000).
   - **Cash on Delivery (COD)**: Doorstep cash settlement with courier.
   - **Direct Bank Transfer**: Displays atelier bank account details, allows file upload of payment receipt/slip with instant image preview, or manual reference number entry.
4. **Order Confirmation & WhatsApp Concierge**:
   - Unique Sri Lanka order number (e.g. `#001-LK-84920`).
   - 1-click **WhatsApp Confirmation** link pre-filled with order details.
   - Instant printable receipt / packing invoice.
5. **Store Admin Dashboard (Zero-Code Store Management)**:
   - Accessible via the **Admin** link in the footer or the lock button in the hero section (Default passkey: `001admin`).
   - **Full Visual Garment CRUD**:
     - **Add New Garment**: Add new pieces with Title, Fabric category, LKR & auto-calculated USD pricing, product description, and size stock matrix (XS–3XL).
     - **Dual Image Upload**: Upload photos directly from your phone/computer or paste a web URL with live preview.
     - **Edit Garment**: Update any garment's pricing, photos, or story anytime via the modal dialog.
     - **Delete Garment**: 1-click garment removal with confirmation dialog.
     - **Inline Stock & Price Editor**: Tweak stock quantities and prices directly in the inventory table.
   - **Data Safeguards**:
     - **1-Click Backup Export**: Download a full JSON backup file of all garments, orders, and store settings.
     - **1-Click Backup Restore**: Upload a backup JSON file to restore the entire store in seconds.
     - **Reset Demo**: Restore initial factory demo garments with a single click.
   - **Order Fulfillment & Courier Dispatch**:
     - **Orders Tab**: View orders, review high-res bank slips, approve payments, and assign courier tracking numbers.
     - **Export Courier CSV**: Download a courier manifest CSV (compatible with Domex, Prompt, Pronto, Certis) with customer names, delivery addresses, phone numbers, and COD amounts.
   - **Settings Tab**: Update bank account information, WhatsApp concierge number, and courier rates directly from the browser UI without touching code.
6. **Dual-Mode Data Layer**:
   - **Mode 1 (Instant Local)**: Operates out of the box using browser storage with zero external dependencies.
   - **Mode 2 (Cloud Production)**: Connects to a free **Supabase** PostgreSQL cloud database using `supabase_schema.sql`.

---

## Project Structure

```text
├── index.html              # Main storefront, modals, and responsive UI
├── vercel.json             # Vercel deployment configuration & security headers
├── supabase_schema.sql     # PostgreSQL schema with Row-Level Security (RLS)
├── js/
│   ├── config.js           # Districts, shipping tiers, default bank details, Supabase keys
│   ├── store.js            # State store (Products, Bag, Orders, Inventory, Settings)
│   ├── checkout.js         # District calculator, slip uploader, order placement
│   └── admin.js            # Password-protected admin dashboard & slip reviewer
└── README.md               # Documentation & deployment guide
```

---

##  How to Run Locally

You can run this project locally in any of the following ways:

### Option 1: Direct File Open
Double-click [index.html](file:///c:/wamp64/www/001/001/index.html) in your browser.

### Option 2: Local HTTP Server (Node.js)
```bash
npx http-server -p 8080
```
Then visit `http://localhost:8080`.

### Option 3: Local WAMP Server
Since the files are located in `c:\wamp64\www\001\001`, start WAMP and visit:
```text
http://localhost/001/001/
```

---

## Deploy to Vercel ($0 Hosting Cost)

1. Commit and push your changes to GitHub:
   ```bash
   git add .
   git commit -m "feat: complete e-commerce checkout and admin portal"
   git push origin main
   ```
2. Go to [vercel.com](https://vercel.com) and log in with your GitHub account.
3. Click **Add New Project** and select `Akaza-17/001`.
4. Leave all build settings as default and click **Deploy**.
5. Your storefront will be live on a fast, global CDN with free SSL (e.g. `001-two.vercel.app`), and will auto-deploy on every future git push!

---

## Connect Free Cloud Database (Supabase)

1. Create a free account at [supabase.com](https://supabase.com) and create a project.
2. In the Supabase Dashboard, go to **SQL Editor** and paste the contents of [supabase_schema.sql](file:///c:/wamp64/www/001/001/supabase_schema.sql). Click **Run**.
3. In **Settings -> API**, copy your **Project URL** and **anon public key**.
4. Paste them into `js/config.js`:
   ```javascript
   supabase: {
       url: "https://your-project.supabase.co",
       anonKey: "your-anon-public-key"
   }
   ```
