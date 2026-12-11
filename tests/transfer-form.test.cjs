const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  path = require('node:path'),
  Module = require('node:module'),
  ts = require('typescript')
const React = require('react')
const { renderToPipeableStream } = require('react-dom/server')
const { PassThrough } = require('node:stream')
const originalLoad = Module._load
Module._load = function (name, parent, isMain) {
  if (name === 'next/navigation') return { useRouter: () => ({ refresh() {} }) }
  if (name === '../actions' && /(?:transfer|transaction)-panel\.tsx$/.test(parent.filename))
    return {
      makeTransfer: async () => {
        throw Error('Unexpected transfer during render')
      },
      getBankTransactionsByAccount: async () => [],
    }
  if (name.startsWith('@/')) name = path.resolve('src', name.slice(2))
  return originalLoad.call(this, name, parent, isMain)
}
for (const extension of ['.ts', '.tsx']) {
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
}
const { TransferPanel } = require(
  path.resolve('src/modules/transfers/components/transfer-panel.tsx'),
)
const { TransactionPanel } = require(
  path.resolve('src/modules/transactions/components/transaction-panel.tsx'),
)
Module._load = originalLoad

test('transfer screen renders own-account destinations and normal product labels without payment calls', async () => {
  const base = {
    name: 'Checking',
    officialName: 'Checking',
    balance: 100,
    type: 'depository',
    subtype: 'checking',
    externalAccountId: 'external',
    fundingSourceUrl: 'local',
    bankConnectionId: 'connection',
  }
  const accounts = [
    { ...base, id: 'a', shareableId: crypto.randomUUID() },
    { ...base, id: 'b', name: 'Savings', shareableId: crypto.randomUUID() },
  ]
  const html = await new Promise((resolve, reject) => {
    const output = new PassThrough()
    let html = ''
    output.on('data', (chunk) => (html += chunk))
    output.on('end', () => resolve(html))
    output.on('error', reject)
    const stream = renderToPipeableStream(
      React.createElement(TransferPanel, {
        bankAccountsPromise: Promise.resolve(accounts),
        userEmail: 'demo@example.test',
      }),
      {
        onAllReady() {
          stream.pipe(output)
        },
        onError: reject,
      },
    )
  })
  for (const label of ['My accounts', 'Another recipient', 'Destination account', 'Transfer Funds'])
    assert.ok(html.includes(label), label)
  assert.equal((html.match(/role="combobox"/g) || []).length, 2)
  assert.equal(/simulat/i.test(html), false)
})

test('history shows a skeleton before the first account request instead of an empty result', async () => {
  const account = {
    id: 'account',
    name: 'Checking',
    officialName: 'Checking',
    balance: 100,
    shareableId: crypto.randomUUID(),
  }
  const html = await new Promise((resolve, reject) => {
    const output = new PassThrough()
    let html = ''
    output.on('data', (chunk) => (html += chunk))
    output.on('end', () => resolve(html))
    const stream = renderToPipeableStream(
      React.createElement(TransactionPanel, { bankAccountsPromise: Promise.resolve([account]) }),
      {
        onAllReady() {
          stream.pipe(output)
        },
        onError: reject,
      },
    )
  })
  assert.ok(html.includes('data-slot="skeleton"'))
  assert.equal(html.includes('No Transactions Found'), false)
})
