// @vitest-environment node
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { JSDOM } from 'jsdom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const html = readFileSync('public/_br/open/index.html', 'utf8')
const script = html.match(/<script>([\s\S]+?)<\/script>/)[1]
const ready = () => new Response(null, { status: 204, headers: { 'X-BeRanked-Ready': '1' } })
const hang = () => new Promise(() => {})
function launch(hash = '', fetch = vi.fn(hang), language = 'ru') {
  const { window } = new JSDOM(html)
  const replace = vi.fn()
  const { document } = window
  runInNewContext(script, {
    document, navigator: { language }, location: { hash, replace }, fetch,
    setTimeout, clearTimeout, AbortController, addEventListener: window.addEventListener.bind(window),
  })
  return { replace, fetch, window, document, button: document.querySelector('button') }
}

describe('opt-in connection check', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('only retries a fixed public GET, then cancels the long attempt', async () => {
    const get = vi.fn(hang)
    get.mockImplementationOnce(hang).mockResolvedValueOnce(ready())
    const { replace } = launch('#qa', get)
    await vi.advanceTimersByTimeAsync(31000)
    expect(get).toHaveBeenCalledTimes(2)
    for (const [url, opts] of get.mock.calls) {
      expect(url).toBe('/_br/ready')
      expect(opts).toMatchObject({ cache: 'no-store', credentials: 'same-origin', redirect: 'error' })
      expect(opts.method ?? 'GET').toBe('GET')
    }
    expect(get.mock.calls[0][1].signal?.aborted).toBe(true)
    expect(replace).toHaveBeenCalledExactlyOnceWith('/plans?beranked_qa=1#fuel')
  })

  it('has a deadline even when fetch never settles, and can restart', async () => {
    const { button, replace, document, fetch } = launch('#plans')
    await vi.advanceTimersByTimeAsync(30001)
    expect(replace).not.toHaveBeenCalled()
    expect(document.querySelector('h1').textContent).toContain('Нет ответа')
    fetch.mockResolvedValueOnce(ready())
    button.click()
    await vi.advanceTimersByTimeAsync(10)
    expect(replace).toHaveBeenCalledExactlyOnceWith('/plans#fuel')
  })

  it('does not follow a stale response or forward arbitrary fragments', async () => {
    let finish
    const get = vi.fn(() => new Promise(resolve => { finish = resolve }))
    const { button, replace, document } = launch('#//example.org/', get, 'en')
    expect(document.querySelector('a').getAttribute('href')).toBe('/')
    button.click()
    finish(ready())
    await vi.advanceTimersByTimeAsync(31000)
    expect(replace).not.toHaveBeenCalled()
    expect(button.textContent).toBe('Try again')
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('does not accept an unrelated 204 or keep retrying a rate limit', async () => {
    const get = vi.fn(hang).mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
    const { replace } = launch('', get)
    await vi.advanceTimersByTimeAsync(35000)
    expect(get).toHaveBeenCalledTimes(2)
    expect(replace).not.toHaveBeenCalled()
  })

  it('bounds total requests on repeated failures and stops on pagehide', async () => {
    const { window, replace, fetch, button } = launch('', vi.fn(hang).mockRejectedValue(new Error()))
    await vi.advanceTimersByTimeAsync(30000)
    expect(fetch).toHaveBeenCalledTimes(9)
    button.click()
    window.dispatchEvent(new window.Event('pagehide'))
    await vi.advanceTimersByTimeAsync(30000)
    expect(fetch).toHaveBeenCalledTimes(10)
    expect(replace).not.toHaveBeenCalled()
  })
})
