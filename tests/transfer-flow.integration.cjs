const { test } = require('node:test')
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
let sessionUser
const originalLoad = Module._load
Module._load = function (name, parent, isMain) {
  if (name === '@/modules/auth/actions/auth')
    return { getLoggedInUser: async () => ({ success: true, data: sessionUser }) }
  if (name === 'next/cache') return { revalidatePath() {} }
  if (name === '@sentry/nextjs' && parent.filename.endsWith('next.config.ts'))
    return { withSentryConfig: (config) => config }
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
const { makeTransfer } = require(path.resolve('src/modules/transfers/actions/index.ts'))
const bankActions = require(path.resolve('src/modules/bankAccounts/actions/index.ts'))
const historyActions = require(path.resolve('src/modules/transactions/actions/index.ts'))
const imageOptions = require(path.resolve('next.config.ts')).default.images
Module._load = originalLoad
const { ImageConfigContext } = require('next/dist/shared/lib/image-config-context.shared-runtime')
const { imageConfigDefault } = require('next/dist/shared/lib/image-config')
function historyScreen(accounts) {
  return React.createElement(
    ImageConfigContext.Provider,
    { value: { ...imageConfigDefault, ...imageOptions } },
    React.createElement(TransactionPanel, { bankAccountsPromise: Promise.resolve(accounts) }),
  )
}

const { Client, TablesDB, Databases, Query } = require('node-appwrite')
const enabled = process.env.RUN_TRANSFER_INTEGRATION === '1'
test(
  'real transfer form persists both balances and histories through Appwrite',
  { skip: !enabled, timeout: 120000 },
  async () => {
    const client = new Client()
      .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
      .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT)
      .setKey(process.env.NEXT_APPWRITE_KEY)
    const db = new TablesDB(client)
    const connections = await db.listRows({
      databaseId: process.env.APPWRITE_DB,
      tableId: process.env.APPWRITE_BANK_CONNECTION_COLLECTION,
      queries: [Query.limit(1)],
    })
    const connection = connections.rows[0]
    const row = await new Databases(client).getDocument(
      process.env.APPWRITE_DB,
      process.env.APPWRITE_USER_COLLECTION,
      connection.userId,
    )
    sessionUser = { ...row, id: row.$id }
    const before = await bankActions.getBankAccountsByUser({ userId: sessionUser.id })
    assert.ok(before.length >= 2, 'Two linked accounts are needed')
    const [sender, receiver] = before
    assert.ok(sender.balance >= 5, 'The source needs at least USD 5')
    let result
    submit = async (input) => {
      result = await makeTransfer(input)
      return result
    }
    history = (input) => historyActions.getBankTransactionsByAccount(input)
    const note = 'DOM flow verification ' + crypto.randomUUID().slice(0, 8)
    try {
      await act(async () => {
        render(
          React.createElement(TransferPanel, {
            bankAccountsPromise: Promise.resolve(before),
            userEmail: sessionUser.email,
          }),
        )
      })
      const user = userEvent.setup()
      await user.click(screen.getAllByRole('combobox')[0])
      await user.click(screen.getByRole('option', { name: new RegExp(sender.name) }))
      await user.click(screen.getAllByRole('combobox')[1])
      await user.click(screen.getByRole('option', { name: new RegExp(receiver.name) }))
      await user.clear(screen.getByRole('spinbutton'))
      await user.type(screen.getByRole('spinbutton'), '5')
      await user.type(
        screen.getByPlaceholderText('Enter a note for this transfer (optional)'),
        note,
      )
      await user.click(screen.getByRole('button', { name: 'Transfer Funds' }))
      await waitFor(() => assert.equal(refreshed, 1), { timeout: 60000 })
      assert.equal(result.success, true, result.error?.message)
      const after = await bankActions.getBankAccountsByUser({ userId: sessionUser.id })
      assert.equal(after.find((a) => a.id === sender.id).balance, sender.balance - 5)
      assert.equal(after.find((a) => a.id === receiver.id).balance, receiver.balance + 5)
      cleanup()
      await act(async () => {
        render(historyScreen(after))
      })
      const debitRow = (await screen.findByText(note, {}, { timeout: 30000 })).closest('tr')
      assert.ok(debitRow.textContent.includes('-$5.00'))
      await user.click(screen.getByRole('combobox'))
      await user.click(screen.getByRole('option', { name: new RegExp(receiver.name) }))
      await waitFor(() => assert.ok(screen.getByText(note)), { timeout: 30000 })
      const creditRow = screen.getByText(note).closest('tr')
      assert.ok(creditRow.textContent.includes('$5.00'))
      assert.equal(creditRow.textContent.includes('-$5.00'), false)
      cleanup()
      const refreshedAccounts = await bankActions.getBankAccountsByUser({ userId: sessionUser.id })
      await act(async () => {
        render(historyScreen(refreshedAccounts))
      })
      assert.ok(await screen.findByText(note, {}, { timeout: 30000 }))
    } finally {
      cleanup()
      if (result?.success) {
        const reverse = await makeTransfer({
          senderBankAccountId: receiver.id,
          shareableId: sender.shareableId,
          recipientEmail: sessionUser.email,
          amount: 5,
          note: 'DOM verification reversal',
          requestId: crypto.randomUUID(),
        })
        assert.equal(reverse.success, true, reverse.error?.message)
        const restored = await bankActions.getBankAccountsByUser({ userId: sessionUser.id })
        assert.deepEqual(
          restored.map((a) => a.balance),
          before.map((a) => a.balance),
        )
      }
    }
  },
)
