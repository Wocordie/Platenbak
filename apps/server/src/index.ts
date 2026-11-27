import { pathToFileURL } from 'node:url'

import { serve } from '@hono/node-server'
import { Hono } from 'hono'

export const app = new Hono()

app.get('/api/health', (c) => c.json({ ok: true }))

// Only start listening when run directly (`tsx src/index.ts`), not when imported by tests.
const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href

if (isMain) {
  const port = Number(process.env.PORT ?? 8787)
  serve({ fetch: app.fetch, port })
  console.log(`server listening on http://localhost:${port}`)
}
