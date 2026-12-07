# BizFlow frontend

React 19, Vite, JSX, React Router, Zustand, Axios, Tailwind CSS, Lucide, Recharts, React Hook Form, Zod, i18next va Framer Motion asosidagi frontend.

## Ishga tushirish

```sh
cd bizflow
npm ci
npm run dev
npm run build
```

Bosh sahifada **Namuna kabineti** tugmasi orqali namunaviy kabinetni oching. Demo ma’lumotlar har bir demo biznes uchun ushbu brauzerda saqlanadi. Haqiqiy tokenlar va API kalitlar Zustand persist yoki localStorage’ga yozilmaydi. Auth sessiyasi xotirada, shuning uchun to‘liq sahifa yangilansa qayta kirish kerak. Mahalliy demo rejimda bosh sahifadagi **Super Admin → Demo panelni ochish** orqali admin kabinetiga kiring. Biznes kabinetining profil menyusida ham shu havola bor. Vercel demo buildida uni ko‘rsatish uchun `VITE_ENABLE_DEMO_ADMIN=true` qo‘ying va frontendni qayta build qiling. Jonli API rejimida demo admin yopiq.

## Frontend papkalari

- `src/routes/` — URL xaritasi va sessiya tekshiruvi.
- `src/layouts/` — biznes kabineti va Super Admin qobig‘i.
- `src/pages/` — har bir bo‘lim o‘z papkasida. Masalan, `products/` katalog va formani, `dashboard/` esa dashboard, grafiklar va faollikni ajratadi.
- `src/components/` — umumiy UI, formalar va buyurtma jadvallari.
- `src/styles/` — bazaviy va moslashuvchan stillar; bo‘lim stillari tegishli JSX yonida alohida CSS fayllarda.
- `src/store/`, `src/hooks/`, `src/services/` — holat, hook’lar va API adapterlar.

Super Admin sahifasi `/admin/dashboard` da. Yangi bot uchun boshlang‘ich sahifa `src/pages/admin/bot/` papkasida, route esa `/admin/bot`. Kanal va buyruqlar bo‘yicha talablar kelgach shu modul kengaytiriladi. Instagram avtomatizatsiyasi biznes kabinetida davom etadi.

## BizFly AI backendga ulash

1. `.env.example` asosida `.env` yarating va `VITE_API_BASE_URL` qiymatiga backendning asosiy URL’ini yozing. Vite konfiguratsiyasiga maxfiy qiymat bermang.
2. Frontend originini backendda `ADMIN_ORIGIN` sifatida yozing. Meta OAuth qaytish manzili backendning `/oauth/instagram/callback` yo‘li bo‘ladi.
3. Backend operatori oldindan yaratgan hisob bilan kiring. Instagram sarlavhali integratsiya kartasida OAuth yangi oynada ochiladi. Ruxsatni bergandan keyin kabinetda akkauntlar ro‘yxatini yangilang.
4. Statik hosting ishlatilganda `/app/*`, `/admin/*` va qolgan frontend routelari uchun `index.html` fallback sozlang.

Jonli rejimda login, akkauntlar va OAuth, Instagram qoidalari va statistika, kommentariyalar tarixi, katalog, suhbat tarixi, matnli DM yuborish, AI pauza va AI sozlamalari mavjud backend endpointlariga bog‘lanadi. Brauzerda saqlanadigan konfiguratsiya sirlarini frontendga qo‘shmang.

## Modullar va cheklovlar

| Interfeys | Hozirgi holat |
| --- | --- |
| Landing, autentifikatsiya, onboarding | Landing va formalar ishlaydi. Demo ro‘yxat va onboarding brauzerda. Ommaviy ro‘yxat, email orqali parol tiklash va doimiy sessiya API kerak. |
| Dashboard, CRM, order, mahsulot, ombor | Demo CRUD, status tarixi, buyurtma hisob-kitobi, Kanban, jadval, katalog import/eksport va ombor kirim/chiqimi mavjud. Jonli rejimda Instagram katalogi ulanadi. Buyurtma, CRM, moliya va ombor uchun backend kerak. |
| Inbox | Demo uch panelli xabarlar. Jonli Instagram matn, tarix va pauza mavjud. Telegram, WhatsApp, media yuborish va AI draft uchun backend kerak. |
| Instagram | Jonli akkaunt ulash/uzish/yangilash, account-level qoidalar va statistika. Post/Reels tanlovi, operator tasdig‘i va chiziqli vizual workflow brauzer qoralamasi. Workflow ijrosi, tarmoqlanishi va to‘liq delivery log uchun backend kerak. |
| AI | Biznes konteksti, prompt va sarf limitlari backend bilan ishlaydi. Assistant va Content Studio qoralamalari saqlanadi. Generatsiya, savdo tahlili va fayl yuklash endpointlari kerak. |
| Management va Super Admin | Jamoa huquqlari, bildirishnomalar va tarif tanlash demo. Admin alohida route va demo rol bilan himoyalangan. Admin dataset va amallar, real RBAC, obuna, hisob-kitob va yordam ticketlari uchun backend kerak. |
| Tillar | Navigatsiya, asosiy Dashboard atamalari va umumiy amallar UZ/RU/EN. Maxsus forma maydonlari va uzun tushuntirishlarning bir qismi o‘zbekcha. |

Jonli Meta/Claude va to‘lov servislari frontendan bevosita chaqirilmaydi. Bu repo o‘zgarishlari production deploy yoki pullik resursni ishga tushirmaydi.

## Brauzer tekshiruvlari

`npx playwright install chromium` yoki mahalliy Chromium bo‘lsa `CHROMIUM_PATH=/usr/bin/chromium` orqali brauzerni tanlang.

- Demo: bir terminalda `VITE_ENABLE_DEMO_ADMIN=true npm run dev -- --strictPort`, ikkinchisida `npm test`. Test navigatsiya, himoyalangan route, validatsiya, katalog, buyurtma, Inbox, workflow, til, tema va mobil overflow’ni tekshiradi.
- API adapter: alohida terminalda `VITE_API_BASE_URL=/ npm run dev -- --port 3001 --strictPort --bypass-lock`, keyin `npm run test:live`. Playwright HTTP javoblarini mock qiladi va Authorization, real API shaklidagi ma’lumotlar, DM idempotency headeri, qoidalarni saqlash va token persist qilinmasligini tekshiradi.

## Vercel

Vercel’dagi **Root Directory** qiymatini repo ildizida qoldiring. Repo ildizidagi `vercel.json` Vite buildni `bizflow/` ichida bajaradi, `bizflow/dist` ni e’lon qiladi va dashboard kabi React Router sahifalari uchun fallback qo‘shadi. Frontend demo rejimi uchun environment variable kerak emas. Jonli rejim uchun `VITE_API_BASE_URL` ni alohida backend URL’iga sozlang. Express backend alohida servisda ishlaydi.

Backend Telegram tasdiqlash uchun sozlanganida ro‘yxatdan o‘tish formasidan Telegram botga o‘ting va bot bergan kodni saytda kiriting. Tasdiqlangan admin akkaunti telefon yoki email bilan kirganda `/admin/dashboard` sahifasiga o‘tadi. [Backend sozlamalari](../docs/deployment.md#telegram-orqali-akkaunt-tasdiqlash)
