// Protocol contract checks, run after the Q&A evals (bun run test:mcp-evals).
// stdio: every tool's outputSchema against the whole catalog, prompts,
// completions, resources, error paths and submit dry runs.
// HTTP: the Streamable HTTP middleware (Origin, CORS, headers, versions).

import { readFileSync } from 'node:fs'
import type { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/sdk/types.js'

const CHARACTER_LIMIT = 25000

let failures = 0
function check(ok: boolean, label: string, detail = ''): void {
  if (!ok) failures += 1
  console.log(`${ok ? 'PASS' : 'FAIL'} [contract] ${label}${!ok && detail ? ` — ${detail}` : ''}`)
}

function field(payload: unknown, key: string): unknown {
  return payload !== null && typeof payload === 'object'
    ? (payload as Record<string, unknown>)[key]
    : undefined
}

function textOf(result: { content?: unknown }): string {
  const first = Array.isArray(result.content) ? result.content[0] : undefined
  return String(field(first, 'text') ?? '')
}

const LIST_TOOLS = [
  ['list_sites', 'get_site'],
  ['list_extensions', 'get_extension'],
  ['list_mcp_servers', 'get_mcp_server'],
  ['list_skills', 'get_skill'],
] as const

/** The SDK client validates structuredContent against each tool's outputSchema. */
async function sweepRecords(client: Client): Promise<void> {
  for (const [listTool, getTool] of LIST_TOOLS) {
    let checked = 0
    let error = ''
    for (let offset = 0; ; offset += 100) {
      const listed = await client.callTool({
        name: listTool,
        arguments: { limit: 100, offset, response_format: 'json' },
      })
      check(
        textOf(listed).length <= CHARACTER_LIMIT,
        `${listTool} json page ${offset} within CHARACTER_LIMIT`,
      )
      const items = field(listed.structuredContent, 'items') as unknown[]
      for (const item of items) {
        const slug = String(field(item, 'slug'))
        try {
          const r = await client.callTool({ name: getTool, arguments: { slug } })
          if (r.isError) error ||= `${slug}: ${textOf(r)}`
        } catch (e) {
          error ||= `${slug}: ${e instanceof Error ? e.message : String(e)}`
        }
        checked += 1
      }
      if (field(listed.structuredContent, 'has_more') !== true) break
    }
    check(!error && checked > 0, `${getTool} output matches schema for all ${checked}`, error)
  }
}

async function callsOk(client: Client): Promise<void> {
  const calls: Array<[string, Record<string, unknown>]> = [
    ['search', { query: 'postgres' }],
    ['get_stats', {}],
    ['list_categories', {}],
    ['list_tags', {}],
    ['find_by_tags', { tags: ['ai'], match: 'any' }],
    ['get_trending', { sort: 'popular' }],
    ['get_related', { kind: 'mcp', slug: 'holy-grail-mcp', include_other_kinds: true }],
  ]
  for (const [name, args] of calls) {
    try {
      const r = await client.callTool({ name, arguments: args })
      check(!r.isError && r.structuredContent !== undefined, `${name} returns structured output`)
    } catch (e) {
      check(false, `${name} returns structured output`, String(e))
    }
  }
}

async function stdioContract(client: Client): Promise<void> {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  check(
    client.getServerVersion()?.version === pkg.version,
    'serverInfo.version matches package.json',
    `${client.getServerVersion()?.version} vs ${pkg.version}`,
  )

  const { tools } = await client.listTools()
  check(tools.length === 19, 'stdio lists 19 tools', String(tools.length))
  const missing = tools.filter((t) => !t.outputSchema || !t.annotations).map((t) => t.name)
  check(missing.length === 0, 'every tool declares outputSchema + annotations', missing.join(', '))

  await sweepRecords(client)
  await callsOk(client)

  const missingSite = await client.callTool({ name: 'get_site', arguments: { slug: 'zz-nope' } })
  check(
    missingSite.isError === true && textOf(missingSite).includes('list_sites'),
    'unknown slug -> isError with a hint',
  )
  const badInput = await client.callTool({ name: 'search', arguments: { query: 'a' } })
  check(badInput.isError === true, 'invalid input -> isError')

  const submission = {
    description: 'A contract-test placeholder that is never sent anywhere.',
    category: 'Development - Tooling',
    dry_run: true,
  }
  const fresh = await client.callTool({
    name: 'submit_site',
    arguments: { ...submission, name: 'Zz Contract Probe', url: 'https://zz-probe.invalid' },
  })
  check(
    !fresh.isError && field(fresh.structuredContent, 'dry_run') === true,
    'submit_site dry_run previews without sending',
  )
  const duplicate = await client.callTool({
    name: 'submit_site',
    arguments: { ...submission, name: 'Holy Grail MCP', url: 'https://zz-probe.invalid' },
  })
  check(duplicate.isError === true, 'submit_site rejects a catalog duplicate')

  const { prompts } = await client.listPrompts()
  check(prompts.length === 5, 'lists 5 prompts', String(prompts.length))
  const prompt = await client.getPrompt({
    name: 'recommend_tools',
    arguments: { task: 'self-host postgres' },
  })
  check(prompt.messages.length > 0, 'prompts/get recommend_tools returns messages')
  const completion = await client.complete({
    ref: { type: 'ref/prompt', name: 'setup_skill' },
    argument: { name: 'slug', value: 'audit' },
  })
  check(completion.completion.values.length > 0, 'completion/complete suggests skill slugs')

  const { resourceTemplates } = await client.listResourceTemplates()
  check(resourceTemplates.length === 4, 'lists 4 resource templates')
  const resource = await client.readResource({ uri: 'holygrail://mcp/holy-grail-mcp' })
  const body = String(field(resource.contents[0], 'text') ?? '')
  check(body.includes('"slug": "holy-grail-mcp"'), 'resources/read returns the record')
}

// ---- HTTP middleware ----

type Handler = (request: Request) => Promise<Response>

const ALLOWED = 'https://holy-grail-eta.vercel.app'

function rpc(
  method: string,
  params: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Request {
  return new Request('http://localhost/mcp', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': LATEST_PROTOCOL_VERSION,
      ...headers,
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
}

async function httpContract(handle: Handler): Promise<void> {
  const list = await handle(rpc('tools/list'))
  const listed = list.ok ? await list.json() : null
  check(field(field(listed, 'result'), 'tools') instanceof Array, 'HTTP tools/list -> 200')
  const tools = field(field(listed, 'result'), 'tools') as unknown[]
  check(tools?.length === 18, 'HTTP lists 18 tools (no install_skill)', String(tools?.length))

  const call = { name: 'get_stats', arguments: {} }
  const named = await handle(
    rpc('tools/call', call, { 'mcp-method': 'tools/call', 'mcp-name': 'get_stats' }),
  )
  check(named.status === 200, 'matching Mcp-Method + Mcp-Name -> 200', String(named.status))
  const wrongName = await handle(rpc('tools/call', call, { 'mcp-name': 'search' }))
  check(wrongName.status === 400, 'mismatched Mcp-Name -> 400', String(wrongName.status))
  const wrongMethod = await handle(rpc('tools/call', call, { 'mcp-method': 'tools/list' }))
  check(wrongMethod.status === 400, 'mismatched Mcp-Method -> 400', String(wrongMethod.status))
  const resourceName = await handle(
    rpc(
      'resources/read',
      { uri: 'holygrail://mcp/holy-grail-mcp' },
      { 'mcp-name': 'holygrail://mcp/holy-grail-mcp' },
    ),
  )
  check(resourceName.status === 200, 'Mcp-Name = resource uri -> 200', String(resourceName.status))

  const noVersion = rpc('tools/list')
  noVersion.headers.delete('mcp-protocol-version')
  check((await handle(noVersion)).status === 400, 'missing MCP-Protocol-Version -> 400')

  const unknown = await handle(rpc('nope/method'))
  const unknownBody = await unknown.json().catch(() => null)
  check(
    field(field(unknownBody, 'error'), 'code') === -32601,
    'unknown method -> JSON-RPC -32601',
    JSON.stringify(unknownBody),
  )

  const evil = await handle(rpc('tools/list', {}, { origin: 'https://evil.example' }))
  check(evil.status === 403, 'foreign Origin -> 403', String(evil.status))
  check(
    !evil.headers.get('access-control-allow-origin'),
    'foreign Origin gets no CORS allow header',
  )
  const good = await handle(rpc('tools/list', {}, { origin: ALLOWED }))
  check(
    good.headers.get('access-control-allow-origin') === ALLOWED,
    'allowlisted Origin is echoed in CORS',
  )
  const preflight = await handle(
    new Request('http://localhost/mcp', { method: 'OPTIONS', headers: { origin: ALLOWED } }),
  )
  const allowHeaders = preflight.headers.get('access-control-allow-headers') ?? ''
  check(!/authorization/i.test(allowHeaders), 'CORS does not advertise authorization', allowHeaders)
  const noOrigin = await handle(rpc('tools/list'))
  check(
    !noOrigin.headers.get('access-control-allow-origin'),
    'no Origin -> no wildcard CORS header',
    String(noOrigin.headers.get('access-control-allow-origin')),
  )

  await clientIpForwarding(handle)
}

/** Hosted submits forward the end-user IP to Supabase only with the shared secret. */
async function clientIpForwarding(handle: Handler): Promise<void> {
  const env = { VERCEL: process.env.VERCEL, SECRET: process.env.HOLY_GRAIL_PROXY_SECRET }
  const realFetch = globalThis.fetch
  const sent: Headers[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    sent.push(new Headers(init?.headers))
    return Response.json({ ok: true, id: 'stub', status: 'pending' }, { status: 201 })
  }) as typeof fetch
  const submitCall = (secret: string | undefined) => {
    process.env.VERCEL = '1'
    if (secret) process.env.HOLY_GRAIL_PROXY_SECRET = secret
    else delete process.env.HOLY_GRAIL_PROXY_SECRET
    return handle(
      rpc(
        'tools/call',
        {
          name: 'submit_site',
          arguments: {
            name: 'Contract Probe Tool',
            url: 'https://contract-probe.invalid',
            description: 'Synthetic submission used by the contract test (fetch is stubbed).',
            category: 'Development - Tooling',
          },
        },
        { 'x-real-ip': '203.0.113.7' },
      ),
    )
  }
  try {
    await submitCall('s3cret')
    const withSecret = sent.at(-1)
    check(
      withSecret?.get('x-holy-grail-client-ip') === '203.0.113.7' &&
        withSecret.get('x-holy-grail-proxy-secret') === 's3cret',
      'hosted submit forwards client IP with the proxy secret',
    )
    await submitCall(undefined)
    check(
      sent.length === 2 && !sent[1].has('x-holy-grail-client-ip'),
      'no proxy secret -> client IP not forwarded',
    )
  } finally {
    globalThis.fetch = realFetch
    for (const [key, value] of [
      ['VERCEL', env.VERCEL],
      ['HOLY_GRAIL_PROXY_SECRET', env.SECRET],
    ] as const) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

/** Runs both suites; returns the number of failed checks. */
export async function runContract(client: Client, handle: Handler): Promise<number> {
  await stdioContract(client)
  await httpContract(handle)
  return failures
}
