# Meta, Claude va Railway sozlamalari

## 1. Instagram Login

1. Instagram profilini Business yoki Creator turiga o‘tkazing. Meta Developers’da developer hisobini faollashtiring va Instagram API uchun ilova yarating. Dashboard’da **Instagram API with Instagram Login** variantini tanlang.
2. Instagram konfiguratsiyasidagi App ID va App Secret qiymatlarini `META_APP_ID`, `META_APP_SECRET` orqali sozlang. Facebook Login uchun ishlatiladigan scope va tokenlarni aralashtirmang. Dashboard’dagi OAuth redirect ro‘yxatiga backendning aniq HTTPS manzilini `/oauth/instagram/callback` bilan qo‘shing va shu URL’ni `META_REDIRECT_URI` sifatida yozing.
3. `instagram_business_basic`, `instagram_business_manage_messages`, `instagram_business_manage_comments` ruxsatlarini sozlang. Development rejimida ilova roli berilgan test akkauntidan foydalaning va taklifni qabul qiling. Mijozlar akkauntlari uchun Meta talab qilgan Advanced Access, App Review, biznes verifikatsiyasi, maxfiylik siyosati va ma’lumotlarni o‘chirish jarayonini yakunlang.
4. Webhooks bo‘limida Instagram obyekti, HTTPS `/webhooks/instagram` callback va `META_VERIFY_TOKEN` qiymatini bering. `comments` va `messages` maydonlarini tanlang. Qo‘llab-quvvatlangan Graph API versiyasini dashboard va changelog asosida `META_API_VERSION` ga yozing.
5. Operatorni API orqali ro‘yxatdan o‘tkazing va JWT oling. `POST /api/instagram/oauth` qaytargan URL’ni brauzerda oching va Instagram akkauntiga ruxsat bering. Callback akkauntni webhook’ga obuna qiladi. Har bir qo‘shimcha akkaunt uchun yangi OAuth URL oling.
6. Test akkauntida DM va post/Reels kommentariyasi yuboring. AI va tegishli qoidalarni yoqing. Avtomatik DM uchun oxirgi kiruvchi xabardan 24 soat, private reply uchun tegishli kommentariyadan 7 kun ichida va bir marta yuboriladi. Private reply qabul qiluvchi yozmaguncha oddiy DM ketmaydi. Live comment va HUMAN_AGENT istisnolari ushbu MVP oqimiga kiritilmagan. Testda real provayder rad javoblari va Inbox natijalarini ham tekshiring.
7. Lokal disconnect tokenni o‘chiradi. To‘liq ruxsatni bekor qilish uchun Instagram’da ilova ruxsatini ham olib tashlang.

[Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/) · [Private Replies](https://developers.facebook.com/docs/instagram-platform/private-replies/) · [Graph API changelog](https://developers.facebook.com/docs/graph-api/changelog/)

## 2. Claude

1. Anthropic Console’da workspace va shu workspace uchun API kalitini yarating. Xarajatlarni nazorat qilish uchun provayder billing limitlarini sozlang.
2. Kalitni `ANTHROPIC_API_KEY` orqali bering. Namuna Claude Haiku 4.5 ni tanlaydi. Alohida model ishlatsangiz `CLAUDE_MODEL` va unga mos ikki narx settingini birga yangilang. Misol settinglari 1M input tokeniga 1 USD va 1M output tokeniga 5 USD ni anglatadi. Amaldagi narxni provayder bilan tekshiring.
3. Katalog, biznes ma’lumoti, prompt va per-account limitlarni API orqali sozlang. Handoff holatlarini operator kuzatadi. Katalog konteksti cheklangan. Ushbu MVP buyurtma tizimiga ulanmagan, shuning uchun individual buyurtma holatini operator hal qiladi.

[Anthropic Console](https://console.anthropic.com/) · [Modellar](https://platform.claude.com/docs/en/about-claude/models/overview) · [Narxlar](https://platform.claude.com/docs/en/about-claude/pricing)

## 3. Railway

1. Joylashtirishga rozilik oling va Railway’da GitHub repo asosida servis yarating. Repo ildizidagi Dockerfile va railway.toml ishlatiladi.
2. Doimiy volume’li MongoDB yoki alohida boshqariladigan MongoDB yarating. TLS va autentifikatsiya ishlatiladigan URI’ni servisga `MONGODB_URI` qilib bering. Bitta backend replika bilan boshlang va MongoDB backup siyosatini sozlang.
3. Railway Variables’da namuna qiymatlarini to‘ldiring. `JWT_SECRET`, `BOOTSTRAP_KEY`, `META_VERIFY_TOKEN` va `TOKEN_ENCRYPTION_KEY` uchun alohida `openssl rand -hex 32` natijalaridan foydalaning. Token shifrlash kalitini almashtirish oldindan migratsiya yoki barcha akkauntlarni qayta ulashni talab qiladi.
4. Railway HTTPS domenini yarating va Meta redirect hamda webhook URLs’ni moslang. Servis Railway bergan `PORT` ni o‘qiydi. `/ready` MongoDB va worker holatini tekshiradi. Doimiy xizmat uchun serverless sleep’ni o‘chiring va tanlangan hosting rejasi uzluksiz ishlashini tasdiqlang.
5. Deploy log, `/health`, `/ready` va test akkaunti orqali butun oqimni tekshiring. Restartdan keyin muddati tugagan lease qayta olinadi. `error_logs` va noaniq yuborishlar uchun monitoring hamda qo‘lda tekshiruv jarayonini sozlang.
6. Real mijozlarni ulashdan oldin ma’lumotlarni saqlash/o‘chirish siyosati, Meta review, uptime ogohlantirishlari va backup tiklanishini tekshiring. To‘lov, obuna billing va jamoaviy rollar keyingi bosqich.

[Railway Dockerfiles](https://docs.railway.com/guides/dockerfiles) · [Railway Healthchecks](https://docs.railway.com/guides/healthchecks)

## Telegram orqali akkaunt tasdiqlash

1. Telegram’dagi rasmiy **@BotFather** orqali bot yarating. Tokenni backend muhitidagi `TELEGRAM_BOT_TOKEN`, username’ni `TELEGRAM_BOT_USERNAME` ga yozing. Username boshidagi `@` belgisini olib tashlang.
2. Backend uchun alohida tasodifiy `TELEGRAM_WEBHOOK_SECRET` yarating. Telegram Bot API’dagi `setWebhook` amali bilan ochiq HTTPS manzilingizning `/webhooks/telegram` yo‘lini ro‘yxatdan o‘tkazing. `secret_token` aynan shu qiymat bo‘lsin. `allowed_updates` uchun `["message"]` yetarli.
3. Admin raqamini backendda `SUPER_ADMIN_PHONE=+998990299959` deb belgilang. Frontendga server tokenlarini qo‘ymang. Admin huquqi shu raqam Telegram’da tasdiqlanganda va akkaunt yaratilganda ishlaydi.
4. Vercel frontendi uchun `VITE_API_BASE_URL` ni backendning HTTPS manziliga yozing. Backenddagi `ADMIN_ORIGIN` ga Vercel frontendining originini yozing. Frontendni yangi qiymat bilan qayta build qiling.
5. Frontendda ro‘yxatdan o‘ting, Telegram botni ochib **Start** va **Telefon raqamimni ulashish** tugmalarini bosing. 8 xonali kodni BizFlow formasiga kiriting. Keyin email yoki tasdiqlangan telefon bilan kirish mumkin. Oldindan bootstrap qilingan akkauntlarda telefon tasdiqlovi yo‘q; bu akkauntlar avtomatik admin bo‘lmaydi.

Telegram Bot API ishlashi uchun backend `api.telegram.org` ga, WhatsApp ulanishini tekshirish uchun `graph.facebook.com` ga HTTPS so‘rov yubora olishi kerak. [Telegram setWebhook](https://core.telegram.org/bots/api#setwebhook) · [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/)

### Admin integratsiyalari

- **Telegram** — `/admin/bot` sahifasida tasdiqlash boti konfiguratsiyasi holatini tekshiring. Telegram kanalini Inbox’ga bog‘lash alohida imkoniyat.
- **Instagram** — **Integratsiyalar → Instagram → Ulash** orqali Meta OAuth’ga o‘ting. Avtorizatsiyadan keyin ro‘yxatni yangilang.
- **WhatsApp** — **Integratsiyalar → WhatsApp** formasiga Meta’dagi Phone Number ID va access tokenni kiriting. Server raqam metama’lumotini Meta’da tekshiradi va tokenni shifrlab saqlaydi. WhatsApp xabarlarini yuborish yoki webhook orqali qabul qilish bu ulanish tekshiruviga kirmaydi.
