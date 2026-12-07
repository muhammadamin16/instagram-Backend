# BizFly AI REST API

JSON so‘rovlarida `Content-Type: application/json` ishlating. Admin so‘rovlarida `Authorization: Bearer <JWT>` yuboring. `A` quyidagi jadvalda `/api/accounts/{accountId}` yo‘li. MongoDB `_id` qiymatini URL segmentiga qo‘yishda URL-encode qiling, ayniqsa suhbat identifikatorida.

| Metod va yo‘l | So‘rov | Muvaffaqiyatli javob |
| --- | --- | --- |
| GET /health | — | 200, `status: ok` |
| GET /ready | — | 200, `status: ready` yoki 503 |
| GET /webhooks/instagram | `hub.mode=subscribe`, `hub.verify_token`, `hub.challenge` | 200, challenge matni |
| POST /webhooks/instagram | Meta JSON va `X-Hub-Signature-256` | 200, imzolangan hodisa navbatga yozildi |
| POST /api/auth/register | `email`, `password` (12–128 belgi), `X-Bootstrap-Key` | 201, `id` va `email` |
| POST /api/auth/login | `email`, `password` | 200, `token`, `expiresIn` soniyalarda |
| POST /api/instagram/oauth | JWT | 200, brauzerda ochiladigan `url`, 10 daqiqa amal qiladi |
| GET /oauth/instagram/callback | Meta qaytargan `code` va bir martalik `state` | 200, `id`, `username`, `connected` |
| GET /api/accounts | Sahifalash | 200, akkauntlar ro‘yxati, tokenlarsiz |
| DELETE A | — | 204, lokal ulanish o‘chirildi va token olib tashlandi |
| POST A/refresh | — | 204, token yangilandi yoki 409, hozir yangilab bo‘lmaydi |
| GET A/ai | — | 200, AI sozlamalari |
| PATCH A/ai | Quyidagi AI maydonlaridan kamida bittasi | 200, yangi sozlamalar |
| GET A/rules | — | 200, avtomatizatsiya qoidalari |
| PATCH A/rules | Quyidagi qoida maydonlaridan kamida bittasi | 200, yangi qoidalar |
| GET A/products | Sahifalash | 200, mahsulotlar |
| POST A/products | Mahsulot maydonlari | 201, yangi mahsulot |
| PUT A/products/{id} | To‘liq mahsulot | 200, yangilangan mahsulot |
| DELETE A/products/{id} | — | 204 |
| GET A/conversations | Sahifalash | 200, suhbatlar, `paused` va `handoff` bilan |
| PATCH A/conversations/{id} | `{"paused":true}` yoki `false` | 204, operator pauzasi yoki AI’ni qayta yoqish |
| GET A/conversations/{id}/messages | Sahifalash | 200, tarix, yuborilgan va noaniq holatlar |
| POST A/conversations/{id}/messages | `{"text":"…"}` va `Idempotency-Key` (16–100 belgi) | 201, xabar IDsi. Muvaffaqiyatli takroriy so‘rov 200 |
| GET A/comments | Sahifalash | 200, kommentariyalar va javob vaqtlari |
| GET A/stats | `period=day\|week\|month` | 200, UTC davri, javoblangan kommentariyalar, kiruvchi DM, navbat xatolari va Claude sarfi |

**AI maydonlari** `enabled` boolean, `prompt` 2 000 belgi, `business` 6 000 belgi, `dailyMicroUsd` va `monthlyMicroUsd` 0–1 000 000 000 oralig‘idagi butun son. 1 USD = 1 000 000 mikroUSD. Limit 0 bo‘lsa yangi AI so‘rovi boshlanmaydi. Statistikadagi `unresolvedMicroUsd` provayderda to‘lov yuz bergan-yuz bermagani aniqlanmagan rezerv.

**Qoida maydonlari** `comments`, `direct`, `privateReply` boolean, `keywords` va `blockedWords` har biri 30 tagacha, 80 belgigacha bo‘lgan so‘zlar. Kalit so‘zlar bo‘sh bo‘lsa moslik sharti qo‘llanmaydi. AI va avtomatizatsiya boshida o‘chiq.

**Mahsulot maydonlari** `name` 1–120, `description` 0–400 belgi, `price` noldan kichik bo‘lmagan summa, `currency` uchta katta harf, ixtiyoriy `active` (standart `true`). Narx ko‘rsatilgan valyutaning asosiy birligida.

**Sahifalash** `limit=30&offset=0`, maksimal `limit=100`. **Xatolar** `{"error":"kod"}`. Validatsiyada 400 va `fields`, autentifikatsiyada 401, topilmagan yoki boshqa egaga tegishli resursda 404, yetkazish/ulash konflikti uchun 409, limit uchun 429. `sending` yoki `uncertain` holatidagi xabar bo‘yicha avval Meta Inbox’ni tekshiring. Bir amal uchun bir xil idempotency kalitidan foydalaning.

## Telefon orqali tasdiqlash va platforma boshqaruvi

| Metod | Endpoint | So‘rov va natija |
| --- | --- | --- |
| POST | `/api/auth/register/telegram` | `name, surname, email, phone, password`; `challenge, url, expiresAt` qaytaradi. |
| POST | `/webhooks/telegram` | Telegram private chat update. `X-Telegram-Bot-Api-Secret-Token` tekshiriladi. |
| POST | `/api/auth/register/telegram/verify` | `challenge, code` orqali JWT va akkaunt profilini qaytaradi. Kod 8 xonali, challenge 10 daqiqa va bir martalik. |
| POST | `/api/auth/login` | `identifier, password` orqali email yoki tasdiqlangan telefon bilan kirish. Eski `email, password` formatini ham qabul qiladi. |
| GET | `/api/platform/overview` | Super Admin uchun akkaunt sonlari va Telegram konfiguratsiyasi holati. |
| GET | `/api/platform/users` | Super Admin uchun foydalanuvchilar ro‘yxati. `limit, offset` mavjud. |
| GET/PUT/DELETE | `/api/integrations/whatsapp` | Joriy foydalanuvchining WhatsApp ulanishi. PUT uchun `phoneNumberId, accessToken` kerak. Javobda token bo‘lmaydi. |
