const assert = require('node:assert/strict')
const { chromium } = require('playwright')

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true
  })
  try {
    const page = await browser.newPage()
    const failures = []
    page.on('pageerror', error => failures.push(error.message))
    const account = '/api/accounts/mock-id'
    const delivered = []
    const requests = []
    await page.route('**/api/**', async route => {
      const request = route.request()
      const path = new URL(request.url()).pathname
      requests.push([request.method(), path])
      const resolve = json => route.fulfill({ json })
      if (path === '/api/auth/login') return resolve({ token: 'mock-session', expiresIn: 3600 })
      assert.equal(request.headers().authorization, 'Bearer mock-session')
      if (path === '/api/accounts') return resolve([{ _id: 'mock-id', connected: true, username: 'mock_shop' }])
      if (path === account + '/products') return resolve([{ _id: 'p1', name: 'Live backend item', price: 8000, currency: 'UZS', description: '', active: true }])
      if (path === account + '/conversations') return resolve([{ _id: 'thread/id', sender: 'customer-id', paused: false }])
      if (path === account + '/conversations/thread%2Fid/messages') {
        if (request.method() === 'POST') {
          assert.match(request.headers()['idempotency-key'], /^[a-z0-9-]{36}$/)
          delivered.push(request.postDataJSON().text)
          return resolve({ id: 'sent-message' })
        }
        return resolve([{ _id: 'dm1', text: 'Mock incoming message', createdAt: '2026-12-01T00:00:00Z', direction: 'inbound' }])
      }
      if (path === account + '/rules') return resolve({ comments: true, direct: false, privateReply: false, keywords: ['narxi'], blockedWords: [] })
      if (path === account + '/comments') return resolve([])
      if (path === account + '/stats') return resolve({ repliedComments: 19, inboundMessages: 25, failedJobs: 0, usage: { inputTokens: 10, outputTokens: 4, costMicroUsd: 30, unresolvedMicroUsd: 0 } })
      if (path === account + '/ai') return resolve({ enabled: false, prompt: 'Saved system prompt', business: '', dailyMicroUsd: 0, monthlyMicroUsd: 0 })
      return resolve({})
    })
    const root = process.env.BIZFLOW_LIVE_TEST_URL ?? 'http://127.0.0.1:3001'
    await page.goto(root + '/login')
    await page.getByLabel('Email yoki telefon', { exact: true }).fill('merchant@example.com')
    await page.getByLabel('Parol', { exact: true }).fill('mock password 123')
    await page.getByRole('button', { name: 'Kirish', exact: true }).click()
    await page.waitForURL('**/app/dashboard')
    await page.getByRole('link', { name: 'Mahsulotlar', exact: true }).click()
    await page.getByRole('cell', { name: 'Live backend item', exact: true }).waitFor()
    await page.getByRole('link', { name: 'Xabarlar', exact: true }).click()
    await page.getByText('Mock incoming message', { exact: false }).waitFor()
    await page.getByLabel('Xabar yozish').fill('Mock outgoing reply')
    await page.getByRole('button', { name: 'Yuborish', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('#reply')?.value === '')
    assert.deepEqual(delivered, ['Mock outgoing reply'])
    await page.getByRole('link', { name: 'Avtomatizatsiyalar', exact: true }).click()
    await page.getByText('19', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Qoidalarni saqlash' }).click()
    await page.getByText('Qoidalar saqlandi', { exact: true }).waitFor()
    assert.ok(requests.some(([method, path]) => method === 'PATCH' && path === account + '/rules'))
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('mock-session')), false)

    const verifiedUser = { id: 'verified-owner', name: 'BizFlow Owner', role: 'Super Admin', phoneVerified: true }
    const verifiedToken = 'verified-session'
    const adminPage = await browser.newPage()
    adminPage.on('pageerror', error => failures.push(error.message))
    let whatsapp = null
    await adminPage.route('**/api/**', async route => {
      const request = route.request()
      const path = new URL(request.url()).pathname
      const respond = json => route.fulfill({ json })
      if (path === '/api/auth/register/telegram') {
        assert.equal(request.postDataJSON().phone, '99 029 99 59')
        return respond({ challenge: 'mock-challenge', url: 'https://t.me/BizFlowTestBot?start=mock-challenge' })
      }
      if (path === '/api/auth/register/telegram/verify') {
        assert.deepEqual(request.postDataJSON(), { challenge: 'mock-challenge', code: '12345678' })
        return respond({ token: verifiedToken, user: verifiedUser })
      }
      if (path === '/api/auth/login') {
        assert.equal(request.postDataJSON().identifier, '99 029 99 59')
        return respond({ token: verifiedToken, user: verifiedUser })
      }
      assert.equal(request.headers().authorization, 'Bearer ' + verifiedToken)
      if (path === '/api/platform/overview') return respond({ users: 1, verifiedUsers: 1, instagramAccounts: 0, telegramVerification: true })
      if (path === '/api/accounts') return respond([])
      if (path === '/api/integrations/whatsapp') {
        if (request.method() === 'PUT') {
          assert.deepEqual(request.postDataJSON(), { phoneNumberId: '123456789', accessToken: 'test_wa_key_12345678' })
          whatsapp = { displayPhone: '+998999999999', name: 'BizFlow Test' }
        }
        return respond({ connection: whatsapp })
      }
      return respond([])
    })
    await adminPage.goto(root + '/register')
    await adminPage.getByLabel('Ism', { exact: true }).fill('BizFlow')
    await adminPage.getByLabel('Familiya', { exact: true }).fill('Owner')
    await adminPage.getByLabel('Email', { exact: true }).fill('owner@example.com')
    await adminPage.getByLabel('Telefon', { exact: true }).fill('99 029 99 59')
    await adminPage.locator('input[autocomplete="new-password"]').nth(0).fill('verified password 123')
    await adminPage.locator('input[autocomplete="new-password"]').nth(1).fill('verified password 123')
    await adminPage.getByRole('checkbox').check()
    await adminPage.getByRole('button', { name: 'Ro‘yxatdan o‘tish', exact: true }).click()
    await adminPage.getByRole('link', { name: 'Telegram botni ochish' }).waitFor()
    await adminPage.getByLabel('Tasdiqlash kodi').fill('12345678')
    await adminPage.getByRole('button', { name: 'Akkauntni tasdiqlash' }).click()
    await adminPage.waitForURL('**/admin/dashboard')
    await adminPage.getByRole('navigation', { name: 'Super Admin' }).getByRole('link', { name: 'Integratsiyalar' }).click()
    await adminPage.getByLabel('Phone Number ID').fill('123456789')
    await adminPage.getByLabel('WhatsApp access token').fill('test_wa_key_12345678')
    await adminPage.getByRole('button', { name: 'Tekshirish va ulash' }).click()
    await adminPage.getByText('Raqam Meta’da tasdiqlangan', { exact: true }).waitFor()
    await adminPage.goto(root + '/login')
    await adminPage.getByLabel('Email yoki telefon', { exact: true }).fill('99 029 99 59')
    await adminPage.getByLabel('Parol', { exact: true }).fill('verified password 123')
    await adminPage.getByRole('button', { name: 'Kirish', exact: true }).click()
    await adminPage.waitForURL('**/admin/dashboard')

    assert.deepEqual(failures, [])
  } finally {
    await browser.close()
  }
}

run().then(() => console.log('Mock API integration passed')).catch(error => {
  console.error(error)
  process.exitCode = 1
})
