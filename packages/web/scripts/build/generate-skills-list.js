// generate-skills-list.js
// Reads the repos in the maintainer's public GitHub star list
// (https://github.com/stars/Drakaniia/lists/skilss) through the GraphQL API and
// writes them, in Skill shape, to public/content/skills-list.json — the catalog
// the Skills page renders.
//
// Token: GITHUB_TOKEN / GH_TOKEN, or `gh auth token` when the GitHub CLI is
// logged in. Locally, a missing token or API error keeps the existing committed
// file untouched. In CI (CI=true) those cases fail loudly so the scheduled
// workflow never reports a silent no-op.
//
// Run: `bun run update:skills-list` (weekly via .github/workflows/update-skills-list.yml)

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUTPUT_PATH = resolve(__dirname, '../../public/content/skills-list.json')

const LIST_OWNER = 'Drakaniia'
const LIST_SLUG = 'skilss'
const GRAPHQL = 'https://api.github.com/graphql'

const REPO_FIELDS = `
  __typename
  ... on Repository {
    name
    nameWithOwner
    description
    stargazerCount
    pushedAt
    createdAt
    owner { login }
    primaryLanguage { name }
    defaultBranchRef { name }
    repositoryTopics(first: 8) { nodes { topic { name } } }
    skillMd: object(expression: "HEAD:SKILL.md") { __typename }
  }
`

const LIST_QUERY = `
  query ($login: String!) {
    user(login: $login) {
      lists(first: 50) {
        nodes {
          id
          slug
          name
          items(first: 100) {
            pageInfo { hasNextPage endCursor }
            nodes { ${REPO_FIELDS} }
          }
        }
      }
    }
  }
`

const MORE_ITEMS_QUERY = `
  query ($id: ID!, $after: String!) {
    node(id: $id) {
      ... on UserList {
        items(first: 100, after: $after) {
          pageInfo { hasNextPage endCursor }
          nodes { ${REPO_FIELDS} }
        }
      }
    }
  }
`

function resolveToken() {
  const env = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  if (env) return env
  try {
    return execFileSync('gh', ['auth', 'token'], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

async function graphql(token, query, variables) {
  const res = await fetch(GRAPHQL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'holy-grail/1.0',
    },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`GitHub GraphQL responded ${res.status}`)
  const body = await res.json()
  if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join('; '))
  return body.data
}

async function fetchListRepos(token) {
  const data = await graphql(token, LIST_QUERY, { login: LIST_OWNER })
  const lists = data.user?.lists?.nodes ?? []
  const list = lists.find((l) => l.slug === LIST_SLUG)
  if (!list) {
    const known = lists.map((l) => l.slug).join(', ') || 'none'
    throw new Error(`List "${LIST_SLUG}" not found for ${LIST_OWNER} (found: ${known})`)
  }

  const repos = [...list.items.nodes]
  let { hasNextPage, endCursor } = list.items.pageInfo
  while (hasNextPage) {
    const page = await graphql(token, MORE_ITEMS_QUERY, { id: list.id, after: endCursor })
    const items = page.node.items
    repos.push(...items.nodes)
    ;({ hasNextPage, endCursor } = items.pageInfo)
  }
  return repos.filter((r) => r.__typename === 'Repository')
}

function toSkill(repo) {
  const owner = repo.owner.login
  const created = repo.createdAt ? new Date(repo.createdAt) : null
  return {
    slug: repo.name,
    title: repo.name,
    description: repo.description || `${repo.nameWithOwner} on GitHub`,
    category: repo.primaryLanguage?.name || 'Other',
    parentCategory: 'skills',
    tags: repo.repositoryTopics.nodes.map((n) => n.topic.name),
    views: 0,
    uses: 0,
    stars: repo.stargazerCount,
    language: repo.primaryLanguage?.name ?? '',
    author: owner,
    authorName: owner,
    repoLink: repo.nameWithOwner,
    skillPath: '',
    branch: repo.defaultBranchRef?.name || 'main',
    addedBy: LIST_OWNER,
    featured: false,
    dateAdded: repo.pushedAt || repo.createdAt || '',
    addedDaysAgo: created ? Math.floor((Date.now() - created.getTime()) / 86400000) : 0,
    hasLocalContent: false,
    hasSkillMd: Boolean(repo.skillMd),
  }
}

async function main() {
  const token = resolveToken()
  if (!token) {
    if (process.env.CI) throw new Error('No GitHub token available in CI')
    console.warn('[skills-list] No GitHub token (GITHUB_TOKEN / gh auth) — keeping existing file.')
    return
  }

  try {
    const repos = await fetchListRepos(token)
    const skills = repos.map(toSkill).sort((a, b) => b.stars - a.stars)
    writeFileSync(OUTPUT_PATH, JSON.stringify(skills, null, 2) + '\n', 'utf-8')
    console.log(`[skills-list] ${skills.length} repos from ${LIST_OWNER}/${LIST_SLUG}`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    if (
      !process.env.CI &&
      existsSync(OUTPUT_PATH) &&
      readFileSync(OUTPUT_PATH, 'utf-8').trim().length > 2
    ) {
      console.warn(`[skills-list] ${message} — keeping existing file.`)
      return
    }
    throw err
  }
}

main().catch((err) => {
  console.error('[skills-list] Failed:', err)
  process.exit(1)
})
