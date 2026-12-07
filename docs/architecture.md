# BizFly AI arxitekturasi

Express REST API administratorlarni JWT bilan autentifikatsiya qiladi va har bir so‘rovni akkaunt egasi doirasida tekshiradi. Instagram Login faqat Business va Creator akkauntlarini ulaydi. OAuth holati imzolangan va bir martalik. Tokenlar AES-256-GCM bilan saqlanadi.

Webhook xom tanasining Meta imzosini tekshiradi va hodisani MongoDB navbatiga yozadi. Worker vazifalarni lease orqali oladi va qayta ishga tushganda muddati tugagan lease’larni tiklaydi. Yuborishdan oldin MongoDB’da alohida yozuv yaratiladi. Natijasi noaniq yuborish operator tekshiruviga qoladi, chunki Meta tomonda natija muvaffaqiyatli bo‘lishi mumkin. Ma’lum 429 rad javobi qayta uriniladi.

AI har bir akkauntning katalogi, biznes ma’lumotlari va cheklangan suhbat tarixidan foydalanadi. Claude’ga yuborishdan oldin MongoDB kunlik va oylik xarajatni atomar rezervlaydi. Alohida usage yozuvi haqiqiy foydalanishni hisobga oladi. Operator suhbatni pauza qilishi va qo‘lda javob yuborishi mumkin.

- `src/config.ts` konfiguratsiya va validatsiya
- `src/db.ts` kolleksiyalar va indekslar
- `src/providers.ts` Meta va Claude HTTP mijozlari
- `src/worker.ts` navbat, suhbat, xarajatlar va yuborish
- `src/app.ts` OAuth, webhook va admin REST API
- `src/index.ts` server va worker hayot sikli
- `test/` unit va MongoDB bilan integratsiya testlari
- `docs/` API va joylashtirish yo‘riqnomalari
