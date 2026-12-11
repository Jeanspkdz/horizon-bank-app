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
let submit = async () => ({ success: true, data: 'transfer' })
let history = async () => []
let refreshed = 0
const messages = []
const originalLoad = Module._load
Module._load = function (name, parent, isMain) {
  if (name === 'next/navigation') return { useRouter: () => ({ refresh: () => refreshed++ }) }
  if (name === 'sonner')
    return {
      toast: {
        success: (message) => messages.push(message),
        error: (message) => messages.push(message),
      },
    }
  if (name === '../actions' && parent.filename.endsWith('transfer-panel.tsx'))
    return { makeTransfer: (input) => submit(input) }
  if (name === '../actions' && parent.filename.endsWith('transaction-panel.tsx'))
    return { getBankTransactionsByAccount: (input) => history(input) }
  if (name.startsWith('@/')) name = path.resolve('src', name.slice(2))
  return originalLoad.call(this, name, parent, isMain)
}
for (const extension of ['.ts', '.tsx'])
  require.extensions[extension] = (mod, filename) =>
    mod._compile(
      ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }).outputText,
      filename,
    )
const { TransferPanel } = require(
  path.resolve('src/modules/transfers/components/transfer-panel.tsx'),
)
const { TransactionPanel } = require(
  path.resolve('src/modules/transactions/components/transaction-panel.tsx'),
)
Module._load = originalLoad
const accounts = [
  {
    id: 'checking',
    name: 'Checking',
    officialName: 'Checking account',
    balance: 100,
    shareableId: crypto.randomUUID(),
  },
  {
    id: 'savings',
    name: 'Savings',
    officialName: 'Savings account',
    balance: 200,
    shareableId: crypto.randomUUID(),
  },
]
function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}
afterEach(() => {
  cleanup()
  refreshed = 0
  messages.length = 0
})
async function openTransfer() {
  await act(async () => {
    render(
      React.createElement(TransferPanel, {
        bankAccountsPromise: Promise.resolve(accounts),
        userEmail: 'owner@example.test',
      }),
    )
  })
  return userEvent.setup()
}
async function selectAccount(user, index, name) {
  await user.click(screen.getAllByRole('combobox')[index])
  await user.click(await screen.findByRole('option', { name: new RegExp(name) }))
}
async function enterAmount(user, value) {
  await user.clear(screen.getByRole('spinbutton'))
  await user.type(screen.getByRole('spinbutton'), value)
}

test('own-account form selects destination, submits once, refreshes and clears after success', async () => {
  const calls = [],
    pending = deferred()
  submit = async (input) => {
    calls.push(input)
    return pending.promise
  }
  const user = await openTransfer()
  await selectAccount(user, 0, 'Checking')
  await user.click(screen.getAllByRole('combobox')[1])
  assert.equal(screen.queryByRole('option', { name: /Checking/ }), null)
  await user.click(screen.getByRole('option', { name: /Savings/ }))
  await enterAmount(user, '5.50')
  await user.type(screen.getByPlaceholderText('Enter a note for this transfer (optional)'), 'Lunch')
  const button = screen.getByRole('button', { name: 'Transfer Funds' })
  await user.click(button)
  await waitFor(() => assert.equal(calls.length, 1))
  assert.equal(button.disabled, true)
  assert.equal(calls[0].senderBankAccountId, 'checking')
  assert.equal(calls[0].shareableId, accounts[1].shareableId)
  assert.equal(calls[0].recipientEmail, 'owner@example.test')
  assert.equal(calls[0].amount, 5.5)
  assert.equal(calls[0].note, 'Lunch')
  await act(async () => pending.resolve({ success: true, data: 'transfer' }))
  await waitFor(() => assert.equal(refreshed, 1))
  assert.equal(screen.getByRole('spinbutton').value, '0')
})

test('another-recipient retry retains idempotency key and changing details gets a new one', async () => {
  const calls = []
  submit = async (input) => {
    calls.push(input)
    return { success: false, error: { message: 'Try again' } }
  }
  const user = await openTransfer()
  await selectAccount(user, 0, 'Checking')
  await user.click(screen.getByRole('button', { name: 'Another recipient' }))
  await user.type(
    screen.getByPlaceholderText("Enter recipient's email address"),
    'recipient@example.test',
  )
  const recipientId = crypto.randomUUID()
  await user.type(screen.getByPlaceholderText('Enter sharable ID'), recipientId)
  await enterAmount(user, '5')
  await user.click(screen.getByRole('button', { name: 'Transfer Funds' }))
  await waitFor(() => assert.equal(calls.length, 1))
  await user.click(screen.getByRole('button', { name: 'Transfer Funds' }))
  await waitFor(() => assert.equal(calls.length, 2))
  assert.equal(calls[0].requestId, calls[1].requestId)
  assert.equal(calls[0].shareableId, recipientId)
  await enterAmount(user, '6')
  await user.click(screen.getByRole('button', { name: 'Transfer Funds' }))
  await waitFor(() => assert.equal(calls.length, 3))
  assert.notEqual(calls[1].requestId, calls[2].requestId)
})

test('history never shows a false empty state and ignores stale account responses', async () => {
  const pending = { checking: deferred(), savings: deferred() }
  history = ({ bankAccountId }) => pending[bankAccountId].promise
  await act(async () => {
    render(
      React.createElement(TransactionPanel, { bankAccountsPromise: Promise.resolve(accounts) }),
    )
  })
  assert.equal(screen.queryByText('No Transactions Found'), null)
  const user = userEvent.setup()
  await selectAccount(user, 0, 'Savings')
  await act(async () => pending.checking.resolve([]))
  assert.equal(screen.queryByText('No Transactions Found'), null)
  await act(async () => pending.savings.resolve([]))
  assert.ok(await screen.findByText('No Transactions Found'))
})
