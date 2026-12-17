import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', e => { throw e })
  page.on('console', msg => { if (msg.type() === 'error') throw Error(msg.text()) })
  await page.goto('/')
  await expect(page.locator('#toggle')).toBeVisible({ timeout: 15000 })
  await page.keyboard.press('i')
})

test('driving stops in the map, drag and pinch do not jump, tap reaches the sea', async ({ page }) => {
  const info = page.locator('#inspect')
  const marker = page.locator('#marker')
  await page.keyboard.down('w')
  await expect(info).toContainText('2.00 CL/s')
  await page.keyboard.press('m')
  await expect(info).toContainText('0.00 CL/s')
  const stopped = await info.textContent()
  await page.keyboard.up('w')
  const cdp = await page.context().newCDPSession(page)
  const pinch = async (gap: number) => {
    const touchPoints = [{ x: 190 - gap, y: 425 }, { x: 190 + gap, y: 425 }]
    await cdp.send('Input.dispatchTouchEvent', { type: gap === 30 ? 'touchStart' : 'touchMove', touchPoints })
  }
  await pinch(30)
  await pinch(64)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.locator('#minus')).toBeEnabled()
  await page.mouse.move(193, 400)
  await page.mouse.down()
  await page.mouse.move(146, 450, { steps: 4 })
  await page.mouse.up()
  await expect(marker).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(info).toHaveText(stopped!)
  await page.locator('#toggle').tap()
  await page.touchscreen.tap(15, 175)
  await expect(marker).toBeVisible()
  await page.touchscreen.tap(342, 502)
  await expect(marker).toBeHidden()
  await expect(info).toContainText('sea')
  await page.keyboard.down('s')
  await expect(info).toContainText('-1.00 CL/s')
  await page.keyboard.up('s')
  await expect(info).toContainText('0.00 CL/s')
})

test('each finger owns one axis, and rotation releases both', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page)
  const throttle = page.locator('#throttle')
  const steer = page.locator('#steer')
  const power = { id: 1, x: 48, y: 691 }
  const turn = { id: 2, x: 359, y: 773 }
  for (const [first, second] of [[power, turn], [turn, power]]) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first, second] })
    await expect(throttle).toHaveAttribute('aria-valuenow', '100')
    await expect(steer).toHaveAttribute('aria-valuenow', '100')
    await page.keyboard.press('a')
    await expect(steer).toHaveAttribute('aria-valuenow', '100')
    await expect(page.locator('#inspect')).toContainText('2.00 CL/s')
    await page.setViewportSize({ width: 852, height: 393 })
    await expect(throttle).toHaveAttribute('aria-valuenow', '0')
    await expect(steer).toHaveAttribute('aria-valuenow', '0')
    await expect(page.locator('#inspect')).toContainText('0.00 CL/s')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.setViewportSize({ width: 393, height: 852 })
    await expect(throttle).toHaveCSS('left', '18px')
  }
})

test('desktop map navigation selects the crosshair and preserves a stopped car', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.locator('#toggle').click()
  await page.keyboard.press('Equal')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#cross')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('#marker')).toBeHidden()
  await expect(page.locator('#inspect')).toContainText('x -1.06  z 0.00')
})
