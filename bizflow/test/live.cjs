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
    await page.getByLabel('Email', { exact: true }).fill('merchant@example.com')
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
    assert.deepEqual(failures, [])
  } finally {
    await browser.close()
  }
}

run().then(() => console.log('Mock API integration passed')).catch(error => {
  console.error(error)
  process.exitCode = 1
})
