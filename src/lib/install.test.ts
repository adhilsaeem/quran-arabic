import { describe, expect, it } from 'vitest'
import { installWay, isMobile } from './install'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
const DESKTOP = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

describe('Add to Home Screen', () => {
  it('picks the way this browser adds the app', () => {
    expect(installWay(true, ANDROID, 'Linux', 5)).toBe('prompt')
    expect(installWay(false, IPHONE, 'iPhone', 5)).toBe('ios')
    expect(installWay(false, IPAD, 'MacIntel', 5)).toBe('ios') // iPad asks for the desktop site
    expect(installWay(false, ANDROID, 'Linux', 5)).toBe('android')
    expect(installWay(false, DESKTOP, 'Linux x86_64', 0)).toBe('desktop')
  })
  it('offers it on Home only on phones', () => {
    expect(isMobile(IPHONE)).toBe(true)
    expect(isMobile(ANDROID)).toBe(true)
    expect(isMobile(DESKTOP)).toBe(false)
  })
})
