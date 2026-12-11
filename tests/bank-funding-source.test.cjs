const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')

function loadAction({ duplicate = false, sources = [] } = {}) {
  const href = 'https://api-sandbox.dwolla.com/funding-sources/existing'
  const calls = []
  const duplicateError = Object.assign(new Error('Bank already exists'), {
    body: { code: 'DuplicateResource', _links: { about: { href } } },
  })
  const client = {
    get: async (url) => ({
      body:
        url === 'exchange-partners'
          ? {
              _embedded: {
                'exchange-partners': [{ name: 'Plaid', _links: { self: { href: 'partner' } } }],
              },
            }
          : { _embedded: { 'funding-sources': sources } },
    }),
    post: async (url, body) => {
      calls.push({ url, body })
      if (url.endsWith('funding-sources') && duplicate) throw duplicateError
      return { headers: new Map([['location', url.endsWith('exchanges') ? 'exchange' : href]]) }
    },
  }
  const exports = {}
  const source = ts.transpileModule(
    fs.readFileSync('src/modules/bankConnection/actions/dwolla.ts', 'utf8'),
    {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    },
  ).outputText
  vm.runInNewContext(source, {
    exports,
    console,
    require: (name) => {
      if (name === '../lib/dwolla') return { dwollaClient: client }
      if (name.endsWith('/lib/util'))
        return { equalsIgnoreCase: (a, b) => a.toLowerCase() === b.toLowerCase() }
      if (name.endsWith('/errors')) return { DefaultError: Error }
      throw new Error('Unexpected import ' + name)
    },
  })
  return { action: exports.generateFundingSource, href, calls, duplicateError }
}
const options = {
  customerId: 'customer',
  processorToken: 'sandbox-token',
  bankName: 'Test savings',
  type: 'savings',
}

test('creates a savings funding source with the actual account subtype', async () => {
  const { action, href, calls } = loadAction()
  assert.equal(await action(options), href)
  assert.equal(calls[1].body.bankAccountType, 'savings')
})
test('reuses a duplicate only when it belongs to the customer and matches the subtype', async () => {
  const href = 'https://api-sandbox.dwolla.com/funding-sources/existing'
  const { action } = loadAction({
    duplicate: true,
    sources: [{ bankAccountType: 'savings', removed: false, _links: { self: { href } } }],
  })
  assert.equal(await action(options), href)
})
for (const [label, sources] of [
  ["another customer's source", []],
  [
    'removed source',
    [
      {
        removed: true,
        bankAccountType: 'savings',
        _links: { self: { href: 'https://api-sandbox.dwolla.com/funding-sources/existing' } },
      },
    ],
  ],
  [
    'wrong account subtype',
    [
      {
        bankAccountType: 'checking',
        _links: { self: { href: 'https://api-sandbox.dwolla.com/funding-sources/existing' } },
      },
    ],
  ],
]) {
  test('rejects duplicate reuse for ' + label, async () => {
    const { action, duplicateError } = loadAction({ duplicate: true, sources })
    await assert.rejects(action(options), (error) => error === duplicateError)
  })
}
