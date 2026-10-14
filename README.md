# 001studio | Product Showcase & WhatsApp Commerce

A luxury product showcase website tailored for Sri Lankan fashion, designed to showcase garments to customers and direct them straight to a **WhatsApp chat** to inquire and make purchases. Includes a built-in, non-technical **Visual Admin Portal** backed by a **free Supabase cloud database** and pre-configured for **1-click Netlify deployment**.

---

## 🚀 Why Netlify (and Why Not Shopify)

| Feature | **Netlify (Recommended & Configured)** | **Shopify** |
| :--- | :--- | :--- |
| **Hosting Cost** | **$0 / month** (100% Free Forever tier) | **$39+ / month** minimum subscription |
| **Direct WhatsApp Purchase** | **Native 1-click WhatsApp checkout** pre-filled with garment, price & size | Forces traditional cart & credit card gateway |
| **Code Compatibility** | Deploys this custom HTML/JS/CSS site immediately | Requires rewriting entire site into Shopify Liquid templates |
| **Deployment Time** | **30 seconds** (Drag & Drop or Git connect) | Multi-day store setup & theme configuration |
| **Catalog Management** | Visual Admin portal on your site + free Supabase cloud sync | Shopify Admin dashboard |
| **Custom Domain & SSL** | Free automatic SSL (`yourbrand.netlify.app` or custom domain) | Paid domain configuration |

> **Summary:** Netlify is the clear winner for this showcase. It is 100% free, fast, global, and doesn't charge you $40/month just to show products and redirect inquiries to WhatsApp!

---

## ⚡ How to Deploy on Netlify in 1 Minute

### Method A: Drag & Drop (Zero Code, 30 Seconds)
1. Go to **[app.netlify.com/drop](https://app.netlify.com/drop)** and log in with your email or GitHub.
2. Open your computer file explorer to `c:\wamp64\www\001\001`.
3. Drag the entire project folder directly into the Netlify drop box.
4. Your website is **instantly live** with a free SSL link (e.g. `https://001studio-showcase.netlify.app`)!

### Method B: Connect GitHub Repository (Automatic Updates on Git Push)
1. Commit and push your code to GitHub:
   ```bash
   git add .
   git commit -m "feat: product showcase with whatsapp ordering and supabase cloud sync"
   git push origin main
   ```
2. Log into **[netlify.com](https://www.netlify.com)** and click **Add New Site -> Import an existing project**.
3. Select **GitHub** and pick the repository `Akaza-17/001`.
4. The pre-configured [netlify.toml](file:///c:/wamp64/www/001/001/netlify.toml) will automatically configure all build and header settings.
5. Click **Deploy 001studio**. Any future git push will automatically update your live site!

---

## 🛍️ How Customers Purchase via WhatsApp

1. **On Product Cards**: Every garment in the catalog has a direct **"Order on WhatsApp"** button.
2. **On Quick View Modal**: Customers can inspect photos, read the fabric story, select their size (`XS` to `3XL`), and tap **"Inquire / Order on WhatsApp"**.
3. **On Hero Capsule**: The featured silhouette banner has an instant **"Order on WhatsApp"** button.
4. **Floating Concierge**: A floating WhatsApp button in the bottom-right corner allows visitors to chat with you anytime from anywhere on the page.

### Sample Pre-filled WhatsApp Message
When a customer clicks the WhatsApp button, their WhatsApp app automatically opens with this message ready to send:

```text
Hello 001studio! ✨
I would like to inquire / purchase this garment:

👗 *Garment*: Colombo Minimalist Linen Shift Dress
🏷️ *Price*: Rs. 7,450
📏 *Size*: M
🧵 *Fabric*: Linen
🔗 *Website*: https://your-site.netlify.app

Could you please confirm availability and guide me through the next steps? Thank you!
```

---

## 🔐 Owner-Only Store Management (Garment CRUD)

The Admin Portal is **completely hidden from ordinary visitors and customers**. Only you (the store owner) can reveal and unlock it:

### 🔑 How to Reveal the Admin Portal (Owner Only)
Choose any of these convenient methods to reveal the Admin Portal:

1. **Secret URL Parameter (Recommended for Mobile & PC)**:
   - Visit: `https://your-site.netlify.app/?admin=1` (or `#admin`)
   - Once activated, your browser **remembers your device** so you won't need to type the parameter again.
2. **Secret Brand Gesture (Quick on Phone & PC)**:
   - **Triple-click (tap 3 times)** the `001STUDIO` logo in the top navigation bar or hero card capsule.
3. **Keyboard Shortcut (Desktop)**:
   - Press `Ctrl + Shift + A` (or `Alt + A`) anywhere on the page.

### 🛡️ Unlocking the Admin Portal
1. Click the **Admin** button (now visible in the top navbar, mobile menu, hero pill bar, or footer).
2. Enter the secure store owner passkey: **`Studio001@`**
   *(Note: The input field placeholder has been removed for privacy & security).*
3. The **Garments & Showcase** tab opens automatically:
   - **Add New Garment**: Click **"+ Add New Garment"**.
     - Title, Fabric category (Linen, Cotton, Poly, Silk, etc.)
     - Price in LKR (USD is calculated automatically)
     - Upload a photo directly from your phone/PC **OR** paste an image URL with live preview
     - Description and fabric hand-feel
     - Click **Save Garment**
   - **Edit Garment**: Click **"Edit"** on any garment row to adjust pricing, photos, or descriptions.
   - **Quick Price & Stock Update**: Directly type new prices or stock quantities into the table cells and click **"Save"**.
   - **Delete Garment**: Click **"Delete"** with a confirmation prompt.
   - **Search Filter**: Type any keyword into the admin search bar to find garments instantly.
   - **1-Click Backup Export**: Download a full JSON backup file of your product catalog anytime.
4. **Locking / Re-hiding**:
   - Tap **"Lock"** in the admin header to sign out and lock the portal.
   - To hide the buttons again completely on a device, simply visit `https://your-site.netlify.app/?admin=false`.

---

## ☁️ Free Cloud Database Setup (Supabase Real-Time Sync)

By default, the website saves changes locally. Connecting a **free Supabase database** ensures that when you add or edit garments on your phone or PC, **every customer visiting your website worldwide sees the changes in real time**:

1. Create a free account at **[supabase.com](https://supabase.com)** and create a new project (e.g. `001studio`).
2. In the Supabase sidebar, click **SQL Editor**.
3. Copy the entire contents of [supabase_schema.sql](file:///c:/wamp64/www/001/001/supabase_schema.sql) and paste them into the SQL Editor. Click **Run**.
4. In your Supabase Dashboard, go to **Project Settings -> API**:
   - Copy **Project URL** (e.g. `https://xyzcompany.supabase.co`)
   - Copy **anon / public key** (`eyJhbGci...`)
5. Open your website -> Reveal Admin (`?admin=1` or triple-click logo) -> Unlock (`Studio001@`) -> Click **"WhatsApp & Cloud Sync"** tab:
   - Paste your **WhatsApp phone number** (e.g. `94771234567`)
   - Paste your **Supabase URL** and **Anon Key**
   - Click **"Test Connection"** to verify
   - Click **"Save Configuration"**
6. That's it! The status badge will switch to:  
   `🟢 Supabase Cloud Active (Real-time Multi-device Sync)`

---

## 📁 Project Structure

```text
├── index.html              # Main storefront, WhatsApp ordering, and Admin modal
├── netlify.toml            # Netlify deployment configuration & security headers
├── vercel.json             # Vercel deployment configuration (alternative)
├── supabase_schema.sql     # PostgreSQL schema with Row-Level Security for products
├── js/
│   ├── config.js           # Brand info, default WhatsApp number, and fallback config
│   ├── store.js            # State store, Supabase cloud sync, and WhatsApp URL builders
│   ├── admin.js            # In-page passkey login, visual CRUD, and cloud settings
│   └── checkout.js         # Optional bag checkout logic
├── images/                 # Local garment photography
└── README.md               # Complete documentation & deployment guide
```

---

## 💻 Local Development

Run the site locally using any web server:
```bash
# Option 1: Direct file open
Double click index.html

# Option 2: Local Node HTTP server
npx http-server -p 8080

# Option 3: Local WAMP Server
http://localhost/001/001/
```
