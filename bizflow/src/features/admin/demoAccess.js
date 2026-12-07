import { live } from '../../services/api'

const preference = import.meta.env.VITE_ENABLE_DEMO_ADMIN
export const demoAdminEnabled =
  !live &&
  (preference === 'true' || (import.meta.env.DEV && preference !== 'false'))
export const demoAdminRole = 'Super Admin'
