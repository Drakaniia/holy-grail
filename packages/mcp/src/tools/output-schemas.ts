// Tool outputSchemas. The SDK validates every non-error structuredContent
// against these, so they are the published contract for JSON consumers.
// Records are loose objects: the key fields are typed, and extra catalog
// fields pass through untouched.

import { z } from 'zod'

const kind = z.enum(['site', 'extension', 'mcp', 'skill'])

const pageMeta = {
  total: z.number().int().describe('Matches across all pages'),
  count: z.number().int().describe('Items in this page'),
  offset: z.number().int(),
  has_more: z.boolean(),
  next_offset: z.number().int().nullable().describe('Offset of the next page, or null'),
}

const entrySummary = {
  kind,
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  tags: z.array(z.string()),
  route: z.string().describe('SPA path of the item'),
}

const recordBase = {
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  parentCategory: z.string(),
}

export const siteOutput = z.looseObject({
  ...recordBase,
  stars: z.number(),
  website: z.string(),
  preview: z
    .object({
      image: z.string(),
      small: z.string(),
      width: z.number(),
      height: z.number(),
      capturedAt: z.string(),
      sourceUrl: z.string().optional(),
    })
    .nullable(),
})

export const extensionOutput = z.looseObject({ ...recordBase, website: z.string() })

export const mcpServerOutput = z.looseObject({
  ...recordBase,
  installCommand: z.string(),
  transport: z.string(),
  tools: z.array(z.looseObject({ name: z.string(), description: z.string() })),
})

export const skillOutput = z.looseObject({
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  repoLink: z.string(),
  installHint: z.string().describe('Shell command that installs the skill'),
})

const listItem = z.looseObject({ slug: z.string(), category: z.string() })

export const listOutput = z.object({ ...pageMeta, items: z.array(listItem) })

export const searchOutput = z.object({
  ...pageMeta,
  results: z.array(
    z.object({
      kind,
      slug: z.string(),
      name: z.string(),
      description: z.string(),
      score: z.number(),
      matchStrength: z.enum(['Direct', 'Close', 'Nearest']),
      route: z.string(),
    }),
  ),
})

const kindCounts = z.object({
  sites: z.number().int(),
  extensions: z.number().int(),
  mcp: z.number().int(),
  skills: z.number().int(),
})

export const statsOutput = z.object({
  counts: kindCounts,
  total: z.number().int(),
  byParentCategory: z.record(z.string(), kindCounts),
  data: z.object({
    source: z.enum(['live', 'snapshot']),
    liveEnabled: z.boolean(),
    baseUrl: z.string().nullable(),
    fetchedAt: z.string().nullable().describe('ISO time of the last live refresh'),
    lastError: z.string().nullable(),
  }),
})

const countNode = z.object({ name: z.string(), count: z.number().int() })

export const categoriesOutput = z.object({
  parents: z.array(
    z.object({
      kind,
      parentCategory: z.string(),
      count: z.number().int(),
      categories: z.array(countNode.extend({ subcategories: z.array(countNode) })),
    }),
  ),
})

export const tagsOutput = z.object({
  total: z.number().int(),
  tags: z.array(
    z.object({
      tag: z.string(),
      count: z.number().int(),
      kinds: z.partialRecord(kind, z.number().int()),
    }),
  ),
})

export const byTagsOutput = z.object({
  ...pageMeta,
  items: z.array(z.object({ ...entrySummary, matchedTags: z.array(z.string()) })),
})

export const trendingOutput = z.object({
  sort: z.enum(['newest', 'popular', 'featured']),
  total: z.number().int(),
  items: z.array(
    z.object({
      ...entrySummary,
      addedDaysAgo: z.number().nullable(),
      popularity: z.number(),
      featured: z.boolean(),
    }),
  ),
})

export const relatedOutput = z.object({
  source: z.object({ kind, slug: z.string(), name: z.string() }),
  items: z.array(z.object({ ...entrySummary, score: z.number(), reasons: z.array(z.string()) })),
})

const skipped = z.array(z.object({ path: z.string(), reason: z.string() }))

export const skillFilesOutput = z.object({
  slug: z.string(),
  repo: z.string(),
  branch: z.string(),
  skillDir: z.string(),
  sourceUrl: z.string(),
  installTargets: z.record(z.string(), z.string()),
  installCommand: z.string(),
  partial: z.boolean(),
  files: z.array(
    z.object({
      path: z.string(),
      size: z.number().int(),
      encoding: z.enum(['utf-8', 'base64']),
      content: z.string().optional(),
      omitted: z.string().optional(),
    }),
  ),
  skipped,
})

export const installSkillOutput = z.object({
  installed: z.literal(true),
  path: z.string(),
  files: z.array(z.string()),
  skipped,
  partial: z.boolean(),
  sourceUrl: z.string(),
})

export const submitOutput = z.object({
  ok: z.literal(true),
  dry_run: z.boolean().optional(),
  id: z.unknown().optional().describe('Queue id assigned by the catalog backend'),
  status: z.literal('pending').optional(),
  submission: z.object({
    name: z.string(),
    url: z.string(),
    description: z.string(),
    category: z.string(),
    submitter_note: z.string(),
  }),
})
