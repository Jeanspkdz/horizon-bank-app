const { test, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' })
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'Element',
  'Node',
  'HTMLInputElement',
  'HTMLSelectElement',
  'MutationObserver',
  'Event',
  'MouseEvent',
  'getComputedStyle',
])
  global[key] = key === 'window' ? dom.window : dom.window[key]
Object.defineProperty(global, 'navigator', { configurable: true, value: dom.window.navigator })
global.IS_REACT_ACT_ENVIRONMENT = true
global.DocumentFragment = dom.window.DocumentFragment
global.CustomEvent = dom.window.CustomEvent
global.PointerEvent = dom.window.MouseEvent
dom.window.PointerEvent = dom.window.MouseEvent
HTMLElement.prototype.hasPointerCapture = () => false
HTMLElement.prototype.setPointerCapture = () => {}
HTMLElement.prototype.releasePointerCapture = () => {}
HTMLElement.prototype.scrollIntoView = () => {}
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
const React = require('react')
const { render, screen, waitFor, cleanup, act } = require('@testing-library/react')
const userEvent = require('@testing-library/user-event').default
const fs = require('node:fs'),
  path = require('node:path'),
  Module = require('node:module'),
  ts = require('typescript')
const { within } = require('@testing-library/react')
let calls = 0,
  implementation = async () => {},
  redirects = []
const originalLoad = Module._load
Module._load = function (name, parent, isMain) {
  if (name === 'next/navigation')
    return { useRouter: () => ({ replace: (url) => redirects.push(url), refresh() {} }) }
  if (name === '@/modules/auth/actions/auth')
    return {
      signOut: async () => {
        calls++
        await implementation()
      },
    }
  if (name.startsWith('@/')) name = path.resolve('src', name.slice(2))
  return originalLoad.call(this, name, parent, isMain)
}
for (const extension of ['.ts', '.tsx'])
  require.extensions[extension] = (mod, file) =>
    mod._compile(
      ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }).outputText,
      file,
    )
const { LogoutButton } = require(path.resolve('src/modules/core/components/logout-button.tsx'))
Module._load = originalLoad
afterEach(() => {
  cleanup()
  calls = 0
  redirects = []
  implementation = async () => {}
})
test('opening, cancelling or escaping the dialog does not log out', async () => {
  const user = userEvent.setup()
  render(React.createElement(LogoutButton))
  await user.click(screen.getByRole('button', { name: 'Log out' }))
  assert.ok(screen.getByRole('alertdialog'))
  assert.equal(calls, 0)
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  assert.equal(screen.queryByRole('alertdialog'), null)
  assert.equal(calls, 0)
  await user.click(screen.getByRole('button', { name: 'Log out' }))
  await user.keyboard('{Escape}')
  assert.equal(screen.queryByRole('alertdialog'), null)
  assert.equal(calls, 0)
})
test('confirmation logs out once and navigates only after completion', async () => {
  let resolve
  implementation = () => new Promise((r) => (resolve = r))
  const user = userEvent.setup()
  render(React.createElement(LogoutButton))
  await user.click(screen.getByRole('button', { name: 'Log out' }))
  const confirm = within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Log out' })
  await user.click(confirm)
  assert.equal(calls, 1)
  assert.equal(confirm.disabled, true)
  assert.equal(redirects.length, 0)
  await user.click(confirm)
  assert.equal(calls, 1)
  await act(async () => resolve())
  await waitFor(() => assert.deepEqual(redirects, ['/sign-in']))
  assert.equal(screen.queryByRole('alertdialog'), null)
})
test('a failed logout keeps the dialog open with an actionable error', async () => {
  implementation = async () => {
    throw Error('Network failure')
  }
  const user = userEvent.setup()
  render(React.createElement(LogoutButton))
  await user.click(screen.getByRole('button', { name: 'Log out' }))
  await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Log out' }))
  assert.match((await screen.findByRole('alert')).textContent, /Please try again/)
  assert.ok(screen.getByRole('alertdialog'))
  assert.equal(redirects.length, 0)
})
