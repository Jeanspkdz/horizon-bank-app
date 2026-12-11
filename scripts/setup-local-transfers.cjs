const { Client, TablesDB } = require('node-appwrite')
const db = new TablesDB(
  new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT)
    .setKey(process.env.NEXT_APPWRITE_KEY),
)
const databaseId = process.env.APPWRITE_DB
async function ensure(fn) {
  try {
    await fn()
  } catch (e) {
    if (e.code !== 409) throw e
  }
}
;(async () => {
  await ensure(() =>
    db.createTable({
      databaseId,
      tableId: 'local_transfers',
      name: 'Local transfers',
      permissions: [],
      rowSecurity: true,
    }),
  )
  await ensure(() =>
    db.createIntegerColumn({
      databaseId,
      tableId: process.env.APPWRITE_BANK_ACCOUNT_COLLECTION,
      key: 'simulationBalanceDeltaCents',
      required: false,
      xdefault: 0,
    }),
  )
  for (const [key, size] of [
    ['source', 16],
    ['transferId', 36],
    ['note', 500],
  ])
    await ensure(() =>
      db.createStringColumn({
        databaseId,
        tableId: process.env.APPWRITE_TRANSACTION_COLLECTION,
        key,
        size,
        required: false,
      }),
    )
  for (const [key, size] of [
    ['senderId', 36],
    ['receiverId', 36],
    ['note', 500],
    ['datetime', 40],
  ])
    await ensure(() =>
      db.createStringColumn({ databaseId, tableId: 'local_transfers', key, size, required: false }),
    )
  await ensure(() =>
    db.createIntegerColumn({
      databaseId,
      tableId: 'local_transfers',
      key: 'amountCents',
      required: false,
      min: 0,
    }),
  )
  const columns = [
    [process.env.APPWRITE_BANK_ACCOUNT_COLLECTION, 'simulationBalanceDeltaCents'],
    ...['source', 'transferId', 'note'].map((key) => [
      process.env.APPWRITE_TRANSACTION_COLLECTION,
      key,
    ]),
    ...['senderId', 'receiverId', 'note', 'datetime', 'amountCents'].map((key) => [
      'local_transfers',
      key,
    ]),
  ]
  const deadline = Date.now() + 45000
  for (;;) {
    const statuses = await Promise.all(
      columns.map(([tableId, key]) => db.getColumn({ databaseId, tableId, key })),
    )
    if (statuses.some((column) => column.status === 'failed'))
      throw Error('An Appwrite column failed to provision.')
    if (statuses.every((column) => column.status === 'available')) break
    if (Date.now() >= deadline)
      throw Error('Column provisioning timed out. Rerun setup to check readiness.')
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  console.log('Transfer schema is ready.')
})().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
