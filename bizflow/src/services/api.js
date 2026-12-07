import axios from 'axios'
import { useAuth } from '../store'
export const live = Boolean(import.meta.env.VITE_API_BASE_URL)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 12000,
})
api.interceptors.request.use((config) => {
  const token = useAuth.getState().token
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})
const errorMessages = {
  invalid_credentials: 'Email, telefon yoki parolni tekshiring.',
  invalid_phone: 'Telefon raqamini to‘liq kiriting.',
  account_exists: 'Bu email yoki telefon raqami bilan akkaunt mavjud.',
  telegram_registration_unavailable: 'Telegram boti hali sozlanmagan.',
  invalid_or_expired_verification:
    'Kod noto‘g‘ri yoki muddati tugagan. Kerak bo‘lsa yangi kod oling.',
  whatsapp_credentials_rejected:
    'Meta Phone Number ID yoki access tokenni qabul qilmadi.',
  whatsapp_unavailable: 'Hozircha Meta bilan bog‘lanib bo‘lmadi.',
  admin_required: 'Bu bo‘lim uchun tasdiqlangan admin akkaunti kerak.',
}
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes('/auth/login')
    )
      useAuth.getState().logout()
    return Promise.reject(
      new Error(
        error.response?.data?.error ?? 'Tarmoq bilan bog‘lanib bo‘lmadi',
      ),
    )
  },
)
const path = (id, sub = '') => '/api/accounts/' + encodeURIComponent(id) + sub
export const authService = {
  login: (data) => api.post('/api/auth/login', data),
  startTelegram: (data) => api.post('/api/auth/register/telegram', data),
  verifyTelegram: (data) =>
    api.post('/api/auth/register/telegram/verify', data),
}
export const platformService = {
  overview: () => api.get('/api/platform/overview'),
  users: (limit, offset) =>
    api.get('/api/platform/users', { params: { limit, offset } }),
}
export const whatsappService = {
  connection: () => api.get('/api/integrations/whatsapp'),
  connect: (data) => api.put('/api/integrations/whatsapp', data),
  disconnect: () => api.delete('/api/integrations/whatsapp'),
}
export const integrationService = {
  list: () => api.get('/api/accounts'),
  connect: () => api.post('/api/instagram/oauth'),
  disconnect: (id) => api.delete(path(id)),
  refresh: (id) => api.post(path(id, '/refresh')),
}
export const automationService = {
  rules: (id) => api.get(path(id, '/rules')),
  save: (id, data) => api.patch(path(id, '/rules'), data),
  comments: (id) => api.get(path(id, '/comments')),
}
export const aiService = {
  settings: (id) => api.get(path(id, '/ai')),
  save: (id, data) => api.patch(path(id, '/ai'), data),
}
export const productService = {
  list: (id) => api.get(path(id, '/products')),
  create: (id, data) => api.post(path(id, '/products'), data),
  update: (id, product, data) =>
    api.put(path(id, '/products/' + encodeURIComponent(product)), data),
  remove: (id, product) =>
    api.delete(path(id, '/products/' + encodeURIComponent(product))),
}
const conversation = (id, thread) =>
  path(id, '/conversations/' + encodeURIComponent(thread))
export const messageService = {
  list: (id) => api.get(path(id, '/conversations')),
  history: (id, thread) => api.get(conversation(id, thread) + '/messages'),
  pause: (id, thread, paused) =>
    api.patch(conversation(id, thread), { paused }),
  send: (id, thread, text, key) =>
    api.post(
      conversation(id, thread) + '/messages',
      { text },
      { headers: { 'Idempotency-Key': key } },
    ),
}
export const analyticsService = {
  instagram: (id, period) =>
    api.get(path(id, '/stats'), { params: { period } }),
}
