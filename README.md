# PageTurner Mobile — WAMD TD-TP 5

**Full-Stack E-Commerce Mobile Application with React Native & Expo**

---

## 1. Student & Course Information

- **Student Name:** Brahmi Abbes
- **Group:** AI Group 1 (AI1)
- **Institution:** Higher National School of Advanced Technologies (ENSTA)
- **Module:** Web Application and Mobile Development (WAMD)
- **Assignment:** TD-TP 5 — Build a Full-Stack E-Commerce Mobile App with React Native
- **Academic Year:** 2025 – 2026

---

## 2. Application Description

**PageTurner Mobile** is the React Native & Expo mobile client for the **PageTurner Bookstore** e-commerce platform developed across WAMD Labs 2–4. Rather than building a separate backend, it connects directly to the existing **Node.js / Express REST API** and **MongoDB database** (`TP4_Integration/backend` / `TP3_Backend`).

Users can browse live bookstore products stored in MongoDB, search by title, filter by genre, inspect full book details, manage a persistent shopping cart, register new accounts, sign in using **JWT Bearer authentication**, and perform authenticated catalog operations (`Create`, `Edit`, `Delete` books).

---

## 3. Technologies Used

### Mobile Client (`WAMD-TP5-Mobile`)
- **React Native** `0.88.2` & **React** `19.3.0`
- **Expo SDK** `~58.1.3` (runs directly on physical Android devices via **Expo Go**)
- **React Navigation v7:** `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`
- **Safe Area & Native Screens:** `react-native-safe-area-context`, `react-native-screens`
- **Networking:** `axios` (`^1.22.0`) with request/response interceptors
- **Authentication & Storage:** `expo-secure-store` (encrypted JWT token persistence), `@react-native-async-storage/async-storage` (cart & runtime endpoint persistence)
- **Icons & Fonts:** `@expo/vector-icons` (`Ionicons`), `expo-font`

### Reused Backend & Database (from TP3 / TP4)
- **Runtime & Framework:** Node.js & Express.js 5 (`TP4_Integration/backend`)
- **Database & ODM:** MongoDB (MongoDB Atlas / `mongodb-memory-server` fallback) & Mongoose 9
- **Security:** `jsonwebtoken` (JWT Bearer tokens), `bcryptjs` password hashing, `cors`, `express-rate-limit`

---

## 4. API Used (Reused Endpoints)

All endpoints target the existing Express API base path (`/api`):

| Method | Endpoint | Access | Purpose in Mobile App |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verify backend reachability from phone |
| `GET` | `/api/products` | Public | Load live book catalog (supports `?category=` and `?search=`) |
| `GET` | `/api/products/:id` | Public | Load single book details on `ProductDetailsScreen` |
| `POST` | `/api/auth/register` | Public | Create new user account (`{ name, email, password }`) |
| `POST` | `/api/auth/login` | Public | Authenticate and obtain JWT (`{ email, password }`) |
| `GET` | `/api/auth/me` | Protected (`Bearer JWT`) | Restore and verify current user session |
| `POST` | `/api/products` | Protected (`Bearer JWT`) | Create a new book in MongoDB |
| `PUT` | `/api/products/:id` | Protected (`Bearer JWT`) | Update an existing book in MongoDB |
| `DELETE` | `/api/products/:id` | Protected (`Bearer JWT`) | Remove a book from MongoDB |

---

## 5. Main Features

1. **Five Core Screens + Profile Settings:**
   - **Products Listing (`ProductsScreen`):** 2-column responsive catalog grid loaded from MongoDB, debounced live search, dynamic category pills, stock badges, pull-to-refresh, and `+ Add Book` button when signed in.
   - **Product Details (`ProductDetailsScreen`):** Fetches `/api/products/:id`, displays cover image with fallback, price, synopsis, stock badge, quantity stepper (`1` to `stock`), Add to Cart feedback, and JWT-protected `Edit` / `Delete` actions.
   - **Shopping Cart (`CartScreen`):** Lists selected items with thumbnails, unit prices, `+`/`−` quantity controls (enforcing minimum `1` and available stock), item removal, `Clear Cart`, subtotal/total calculation, checkout simulation, and offline persistence via `AsyncStorage`.
   - **Login (`LoginScreen`):** Email & password sign-in with validation, password visibility toggle, loading spinner, rate-limit/error alerts, and runtime API endpoint link.
   - **Registration (`RegisterScreen`):** Account creation with name, email, password (`>= 6` chars), password confirmation, duplicate email (`409`) handling, and automatic JWT sign-in.
   - **Account & Profile (`ProfileScreen`):** Displays authenticated profile retrieved via `GET /api/auth/me`, JWT security details (`Expo SecureStore`), live server health indicator, runtime API endpoint editor, and Sign Out.
2. **JWT Authentication & Session Persistence:**
   - Tokens are stored encrypted on-device via `expo-secure-store` (Android Keystore / iOS Keychain).
   - Axios request interceptor attaches `Authorization: Bearer <token>` automatically.
   - Axios response interceptor detects `401` expired/invalid tokens, purges stored credentials, and updates `AuthContext`.
3. **Loading, Error & Empty States:**
   - Dedicated `LoadingSpinner`, `ErrorMessage` (with **Retry** and **Configure Server IP** actions), and `EmptyState` components across catalog, details, auth, and cart screens.

---

## 6. Project Structure

```text
WAMD-TP5-Mobile/
├── .env                         # Local API URL (Git-ignored)
├── .env.example                 # Environment template
├── .gitignore                   # Git exclusion rules
├── App.js                       # Root Providers + AppNavigator
├── app.json                     # Expo SDK 58 config & SecureStore plugin
├── index.js                     # Expo entry point
├── package.json                 # Dependencies & scripts
├── README.md                    # Documentation
├── test_mobile_api.mjs          # Automated LAN API integration verification script
├── screenshots/                 # Reserved for manual Expo Go screenshots
└── src/
    ├── components/              # BookCard, CategoryFilter, Header, ApiConfigModal, ProductFormModal, etc.
    ├── constants/               # config.js (LAN IP & presets), theme.js
    ├── context/                 # AuthContext.js, CartContext.js, CatalogContext.js
    ├── hooks/                   # useAuth.js, useCart.js, useCatalog.js
    ├── navigation/              # AppNavigator, TabNavigator, CatalogStackNavigator, AccountStackNavigator
    ├── screens/                 # ProductsScreen, ProductDetailsScreen, CartScreen, LoginScreen, RegisterScreen, ProfileScreen
    ├── services/                # api.js (Axios + timeout/JWT interceptors), storage.js (SecureStore + AsyncStorage)
    └── utils/                   # alert.js, url.js (normalization), requestGuard.js (JS timeout/abort)
```

---

## 7. Backend & Networking Configuration (Physical Android Phone)

> **Important:** On a physical phone running **Expo Go**, `http://localhost:3000` points to the **phone itself** unless USB ADB reverse forwarding (`adb reverse tcp:3000 tcp:3000`) is active.

### Option A: USB Debugging via ADB Reverse (Recommended on USB)
1. Enable **USB Debugging** on your Android phone and connect it to your PC.
2. Map port `3000` (backend) and `8081` (Metro):
   ```powershell
   adb reverse tcp:3000 tcp:3000
   adb reverse tcp:8081 tcp:8081
   ```
3. Set `.env` (or choose **Physical Phone via USB** in the in-app Server Modal):
   ```env
   EXPO_PUBLIC_API_URL=http://127.0.0.1:3000/api
   ```
4. Start Expo with `npx expo start --localhost -c`.

### Option B: Wi-Fi LAN IP (Wireless Expo Go)
- **Active Wi-Fi Adapter (`Wi-Fi 2`):** `172.23.137.120`
- **Wi-Fi LAN API Base URL:** `http://172.23.137.120:3000/api`
- Check `ipconfig` if your local IP changes and update `.env` (`EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:3000/api`), OR tap **Physical Phone (Host Wi-Fi LAN)** in the in-app **Backend API Endpoint** modal.

### Live In-App Adjustment (No Rebuild Needed)
Tap **API: ... • Edit** on the Login screen, **Configure Server IP** on the loading/error screen, or **Account -> Change Endpoint** to test and save a new URL (partial addresses like `127.0.0.1` or `http://127.0.0.1:3000` are automatically normalized to include `:3000/api`).

### Windows Firewall & MongoDB Notes
- Ensure your phone and PC are on the **same Wi-Fi network** (or mobile hotspot).
- If the phone times out connecting to port `3000`, allow Node.js / TCP port `3000` (and `8081` for Metro) in Windows Defender Firewall for Private networks.
- In `TP4_Integration/backend`, if MongoDB Atlas is not whitelisted for your current IP, the backend automatically falls back to `mongodb-memory-server` and seeds 8 sample books so the app always has live data.

---

## 8. Installation & Running Instructions

### Step 1: Start the Existing Backend Server
In a first terminal:
```powershell
cd "c:\Users\BAB AL SAFA\Desktop\TPs\WAMD\TP4_Integration\backend"
npm install
npm start
```
Verify it is listening on port `3000` (check `http://172.23.137.120:3000/api/health`).

### Step 2: Install & Start the Mobile App
In a second terminal:
```powershell
cd "c:\Users\BAB AL SAFA\Desktop\TPs\WAMD\WAMD-TP5-Mobile"
npm install
npx expo start -c
```

### Step 3: Run on Physical Android Phone (Expo Go)
1. Install **Expo Go** from the Google Play Store on your Android phone.
2. Connect your phone and PC to the same Wi-Fi network.
3. Scan the QR code printed in the terminal using **Expo Go** (or run `npx expo start --tunnel` if your router blocks local mDNS/Expo traffic, while ensuring LAN access to port `3000` for the API).

---

## 9. Testing & Verification

### Automated API Verification over LAN IP
With the backend running on port `3000`:
```powershell
cd "c:\Users\BAB AL SAFA\Desktop\TPs\WAMD\WAMD-TP5-Mobile"
node test_mobile_api.mjs
```

### Production Bundle Verification (Android & Web)
```powershell
cd "c:\Users\BAB AL SAFA\Desktop\TPs\WAMD\WAMD-TP5-Mobile"
npx expo export --platform android
```

---

## 10. Required Submission Screenshots

Save your manual screenshots from Expo Go into `WAMD-TP5-Mobile/screenshots/`:
1. `01_products_list.png` — Live book catalog grid loaded from MongoDB
2. `02_product_details.png` — Book details screen with price, synopsis, stock & Add to Cart
3. `03_shopping_cart.png` — Cart screen with items, quantity controls & total
4. `04_login_register.png` — Sign In / Registration screen
5. `05_profile_jwt_or_crud.png` — Authenticated Profile (`/api/auth/me`) or Add/Edit Book modal
