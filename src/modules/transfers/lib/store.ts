// Server-only Appwrite REST adapter for atomic transactions.
export async function transferStore(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(`${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT}/tablesdb${path}`, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/json',
      'X-Appwrite-Project': process.env.NEXT_PUBLIC_APPWRITE_PROJECT!,
      'X-Appwrite-Key': process.env.NEXT_APPWRITE_KEY!,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const data = response.status === 204 ? {} : await response.json()
  if (!response.ok)
    throw Object.assign(new Error(data.message || 'Database operation failed'), {
      code: response.status,
    })
  return data
}
