// Shared tool-response helpers: structured results, actionable errors, and
// CHARACTER_LIMIT handling for both markdown and JSON response formats.

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import { CHARACTER_LIMIT } from '../constants.js'
import { truncate, type PageMeta } from '../format.js'

type ResponseFormat = 'markdown' | 'json'

/** Shared response_format input for every read tool. */
export const responseFormatSchema = z
  .enum(['markdown', 'json'])
  .default('markdown')
  .describe(
    "Output format: 'markdown' for a compact human-readable summary or 'json' for the complete record",
  )

export function ok(text: string, structuredContent?: unknown): CallToolResult {
  const result: CallToolResult = { content: [{ type: 'text', text }] }
  if (structuredContent !== undefined) {
    result.structuredContent = structuredContent as Record<string, unknown>
  }
  return result
}

export function fail(message: string): CallToolResult {
  return { isError: true, content: [{ type: 'text', text: message }] }
}

type KindLabel = 'site' | 'extension' | 'MCP server' | 'skill'

const LIST_TOOL: Record<KindLabel, string> = {
  site: 'list_sites',
  extension: 'list_extensions',
  'MCP server': 'list_mcp_servers',
  skill: 'list_skills',
}

export function notFound(kind: KindLabel, slug: string): CallToolResult {
  return fail(
    `No ${kind} with slug '${slug}'. Use search or ${LIST_TOOL[kind]} to find valid slugs.`,
  )
}

/** Pagination metadata for one page of `sorted`, windowed at `offset`/`limit`. */
export function page<T>(sorted: T[], offset: number, limit: number): PageMeta {
  const count = Math.min(limit, Math.max(0, sorted.length - offset))
  const hasMore = offset + count < sorted.length
  return {
    total: sorted.length,
    count,
    offset,
    has_more: hasMore,
    next_offset: hasMore ? offset + count : null,
  }
}

/** Drops verbose fields (deployCompose, fullDescription) so JSON stays valid and bounded;
 * pages still over the limit lose trailing rows (see shrinkPage). */
const SLIM_REPLACER = (key: string, value: unknown): unknown =>
  key === 'deployCompose' || key === 'fullDescription' ? undefined : value

type Paged = PageMeta & Record<string, unknown>

/** The row array of a paged payload ({ ...PageMeta, items | results }), if any. */
function pageRowsKey(payload: unknown): 'items' | 'results' | undefined {
  if (payload === null || typeof payload !== 'object' || !('offset' in payload)) return undefined
  if (Array.isArray((payload as Paged).items)) return 'items'
  if (Array.isArray((payload as Paged).results)) return 'results'
  return undefined
}

/** Drops trailing rows until the page fits, keeping has_more/next_offset truthful. */
function shrinkPage(payload: Paged, key: 'items' | 'results'): Paged {
  const rows = payload[key] as unknown[]
  let fitted = payload
  for (let keep = rows.length - 1; keep >= 1; keep--) {
    const end = payload.offset + keep
    fitted = {
      ...payload,
      [key]: rows.slice(0, keep),
      count: keep,
      has_more: end < payload.total,
      next_offset: end < payload.total ? end : null,
    }
    if (JSON.stringify(fitted).length <= CHARACTER_LIMIT) break
  }
  return fitted
}

function buildJsonResponse(payload: unknown): CallToolResult {
  let text = JSON.stringify(payload, null, 2)
  if (text.length <= CHARACTER_LIMIT) return ok(text, payload)
  let trimmed: unknown = JSON.parse(JSON.stringify(payload, SLIM_REPLACER))
  text = JSON.stringify(trimmed)
  const key = pageRowsKey(trimmed)
  if (text.length > CHARACTER_LIMIT && key) {
    trimmed = shrinkPage(trimmed as Paged, key)
    text = JSON.stringify(trimmed)
  }
  return ok(text, trimmed)
}

/** Builds the final tool result for the requested response format. */
export function buildResponse(
  format: ResponseFormat,
  markdownText: string,
  payload: unknown,
): CallToolResult {
  if (format === 'json') return buildJsonResponse(payload)
  return ok(truncate(markdownText), payload)
}
