# Ayn's Butik — Diplom işi (Full-Stack E-commerce)

**Müəllif:** Qurbanova Ayan  
**Layihə:** Ayn's Butik — Onlayn Geyim Mağazası  
**Verilənlər bazası:** Google Firebase Cloud Firestore  
**Backend:** Node.js + Express + Firebase Admin SDK + JWT + bcryptjs

Ayn's Butik istifadəçilərin geyim məhsullarına baxması, axtarış etməsi, səbətə əlavə etməsi və sifariş verməsi üçün onlayn mağazadır. Administrator məhsulları, sifarişləri və istifadəçiləri idarə edə bilər. Məlumatlar Firestore-da saxlanılır; giriş və rol yoxlamaları Express backend-də aparılır.

## 1. Texnologiyalar

### Frontend
- React + TypeScript + Vite
- Tailwind CSS
- Redux Toolkit və RTK Query
- React Router

### Backend və verilənlər bazası
- Node.js və Express
- Firebase Cloud Firestore — onlayn NoSQL verilənlər bazası
- Firebase Admin SDK — yalnız serverdə Firestore bağlantısı
- JWT — API sessiyası
- bcryptjs — parolların hash edilməsi
- CORS — frontend domeninə API icazəsi

**Qeyd:** Bu layihədə Firebase Authentication deyil, mövcud Express login/register API-si istifadə olunur. İstifadəçi parolları Firestore-da bcrypt hash formasında saxlanılır. Admin rolu backend tərəfindən yoxlanılır. Firebase service account açarı yalnız backend-də olmalıdır.

## 2. Funksionallıqlar

### Müştəri
- Qeydiyyat və sistemə giriş
- Məhsullara baxış, axtarış və kateqoriya filtri
- Səbət və sevimli məhsullar
- Sifariş yaratmaq və sifariş tarixçəsi
- Profil məlumatlarını və şifrəni yeniləmək

### Administrator
- Ayrı admin paneli və server tərəfində rol yoxlaması
- İdarəetmə statistikası
- Məhsul əlavə etmək, redaktə etmək və silmək
- Sifarişlərə baxmaq və statusunu dəyişmək
- İstifadəçilərə baxmaq, rolunu dəyişmək və hesabı silmək

## 3. Layihə strukturu

```text
work_ayns/
├── frontend/                 # React + TypeScript
│   ├── src/pages/             # Shop, Auth, Checkout, Account, Admin
│   ├── src/store.ts           # Redux Toolkit + RTK Query
│   └── vercel.json
├── backend/
│   ├── server.js              # Express API və icazələr
│   ├── firebase.js            # Firebase Admin / Firestore bağlantısı
│   ├── seed.js                # İstəyə bağlı demo məlumatları
│   ├── mehsullar.js            # Nümunə məhsullar
│   └── .env.example
└── render.yaml                # Render deploy konfiqurasiyası
```

## 4. Firebase Cloud Firestore qurulması

1. https://console.firebase.google.com/ ünvanında Firebase layihəsi yaradın.
2. Layihə adı olaraq `ayns-butik` yaza bilərsiniz. Project ID unikal olacaq; ekranda görünən Project ID-ni qeyd edin.
3. Sol menyudan **Build → Firestore Database → Create database** seçin.
4. **Production mode** seçin və region seçin. Region seçimi sonradan dəyişdirilməsi çətin ola bilər; istifadəçilərə yaxın və mövcud olan region seçin.
5. Database yaradıldıqdan sonra **Project settings → Service accounts** bölməsinə daxil olun.
6. **Generate new private key** seçin və JSON açar faylını endirin.
7. Faylı `backend` qovluğunda `serviceAccountKey.json` adı ilə saxlayın. Bu faylı heç kimə göndərməyin və GitHub-a yükləməyin.
8. `backend/.env.example` faylının surətini `backend/.env` adı ilə yaradın.
9. `.env` daxilində `FIREBASE_PROJECT_ID` dəyərini Firebase Console-da göstərilən Project ID ilə doldurun.
10. Lokal iş üçün `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` sətrini saxlayın.

Firestore Security Rules barədə: backend Firebase Admin SDK ilə qoşulduğu üçün server sorğuları Admin SDK səlahiyyətləri ilə icra olunur. Brauzerə service account açarı və ya Admin SDK məlumatı qoymayın. Bu layihənin brauzer hissəsi Firestore-a birbaşa qoşulmur; bütün əməliyyatlar Express API-dən keçir.

## 5. Lokal işə salmaq (Windows)

Tələb olunur: Node.js LTS və npm.

1. `SETUP-WINDOWS.bat` faylını bir dəfə işə salın (paketlər quraşdırılır).
2. `backend/.env` faylında aşağıdakıları doldurun:

```env
FIREBASE_PROJECT_ID=FirebaseConsole-da-gorunen-project-id
FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json
JWT_SECRET=minimum-32-simvolluq-oz-gizli-acarin
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@aynsbutik.az
ADMIN_PASSWORD=ozune-mexsus-guclu-admin-sifresi
PORT=4000
```

3. `frontend/.env` faylında:

```env
VITE_API_URL=http://localhost:4000/api
```

4. `START-WINDOWS.bat` faylını işə salın.
5. Brauzerdə http://localhost:5173 açın.
6. Backend sağlamlıq yoxlaması: http://localhost:4000/api/health . Cavabda `"database":"Firestore"` görünməlidir.

Alternativ olaraq iki terminalda:

```bash
# Terminal 1
cd backend
npm install
npm start
```

```bash
# Terminal 2
cd frontend
npm install
npm run dev
```

## 6. Məhsul və demo məlumatları

İlkin admin hesabı backend ilk dəfə başlayanda `ADMIN_EMAIL` və `ADMIN_PASSWORD` dəyişənlərindən yaradılır.

Məhsul nümunələrini əlavə etmək üçün:

```bash
cd backend
npm run seed:products
```

Demo istifadəçi və sifariş məlumatları istəyə bağlıdır:

```bash
npm run seed
```

Demo hesabların ilkin şifrəsi `Ayns1234` olur. Bu yalnız nümayiş məlumatıdır; real təqdimat üçün demo hesablarının şifrələrini dəyişin və ya demo məlumatlarını istifadə etməyin.

## 7. Render backend deploy

1. Layihəni GitHub repository-yə yükləyin. `.env`, `serviceAccountKey.json` və bütün açar faylları repository-yə daxil etməyin.
2. Render-də **New → Blueprint** seçib repository-ni qoşun (və ya Web Service yaradın, Root Directory `backend`).
3. Build command: `npm install`; Start command: `npm start`.
4. Render Environment bölməsində bunları yaradın:
   - `FIREBASE_PROJECT_ID` — Firebase Project ID
   - `FIREBASE_SERVICE_ACCOUNT_JSON` — service account JSON faylının bütün məzmunu (tək JSON dəyəri)
   - `JWT_SECRET` — ən az 32 simvolluq təsadüfi gizli açar
   - `CLIENT_URL` — Vercel frontend domeni
   - `ADMIN_EMAIL` — admin email
   - `ADMIN_PASSWORD` — güclü admin şifrəsi
5. `FIREBASE_SERVICE_ACCOUNT_PATH` Render-də istifadə etməyin; Render üçün JSON məzmununu `FIREBASE_SERVICE_ACCOUNT_JSON` dəyişəninə verin.
6. Deploy bitdikdən sonra `https://...onrender.com/api/health` ünvanını açın.

## 8. Vercel frontend deploy

1. Vercel-də GitHub repository-ni import edin.
2. Root Directory: `frontend`.
3. Environment Variables bölməsində `VITE_API_URL` yaradın və dəyər olaraq Render API ünvanını `/api` ilə bitirin. Məsələn: `https://your-api.onrender.com/api`.
4. Deploy edin.
5. Render-də `CLIENT_URL`-i Vercel domeninizə uyğun yeniləyin və backend-i yenidən deploy edin.
6. Vercel-də frontend-i redeploy edin.

## 9. Təhlükəsizlik qeydləri

- `.env` və `serviceAccountKey.json` GitHub-a yüklənməməlidir.
- Firebase service account açarı yalnız backend/Render-də saxlanılır.
- `JWT_SECRET` yalnız backend-də saxlanılır.
- Parollar bcrypt ilə hash edilərək Firestore-da saxlanılır.
- Admin endpoint-ləri backend-də JWT və role yoxlamasından keçir.
- Kartın tam nömrəsi və CVV-si saxlanılmır; demo checkout yalnız kartın son 4 rəqəmini saxlayır. Real kart ödənişi üçün ayrıca ödəniş provayderi inteqrasiyası lazımdır.

## 10. Təhvil veriləcək materiallar

- GitHub repository linki
- Vercel frontend linki
- Render backend linki
- Admin hesabının giriş məlumatları (şifrəni yalnız müəllimə təhlükəsiz şəkildə təqdim edin)
- Layihənin qısa təsviri və funksionallıqları

Deploy linkləri real deploy tamamlandıqdan sonra əlavə edilməlidir.
