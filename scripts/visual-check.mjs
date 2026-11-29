import { chromium } from 'playwright-core'

const BASE = 'http://localhost:4173'
const OUT = '/tmp/opencode/docuflow-test'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] })

async function check(name, url, viewport, language = 'en') {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
  const page = await context.newPage()
  await page.addInitScript((lang) => localStorage.setItem('docuflow-language', lang), language)
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    dir: document.documentElement.dir,
  }))
  const overflow = metrics.scrollWidth - metrics.innerWidth
  console.log(`${name}: ${metrics.innerWidth}px viewport, dir=${metrics.dir}, horizontal overflow=${overflow}px`)
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false })
  await context.close()
  return overflow
}

const overflows = []
overflows.push(await check('home-desktop', BASE, { width: 1440, height: 900 }))
overflows.push(await check('home-mobile', BASE, { width: 375, height: 812 }))
overflows.push(await check('tool-mobile', `${BASE}/tools/merge-pdf`, { width: 375, height: 812 }))
overflows.push(await check('home-rtl-ur', BASE, { width: 390, height: 844 }, 'ur'))
overflows.push(await check('tool-rtl-ar', `${BASE}/tools/image-resizer`, { width: 390, height: 844 }, 'ar'))
overflows.push(await check('privacy-desktop', `${BASE}/privacy`, { width: 1280, height: 900 }))

await browser.close()
if (overflows.some((value) => value > 1)) process.exitCode = 1
