import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { fetchSkillContent, type SkillContent } from '@/lib/github'

export interface Skill {
  slug: string
  title: string
  description: string
  category: string
  parentCategory: string
  tags: string[]
  views: number
  uses: number
  author: string
  authorName: string
  repoLink: string
  skillPath: string
  branch: string
  addedBy: string
  featured: boolean
  dateAdded: string
  addedDaysAgo: number
  hasLocalContent: boolean
  /** GitHub stars (repos from the curated list) */
  stars?: number
  /** Primary repo language (repos from the curated list) */
  language?: string
  /** 'index' | 'project' | 'global' */
  sourceType?: 'index' | 'project' | 'global'
  /** Filesystem path to local SKILL.md */
  localPath?: string
}

const CACHE_KEY = 'skills-content-cache'
const CACHE_TTL = 1000 * 60 * 60 * 24

function getCachedContent(slug: string): SkillContent | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null

    const cache: Record<string, { data: SkillContent; timestamp: number }> = JSON.parse(raw)
    const entry = cache[slug]

    if (!entry) return null
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      delete cache[slug]
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
      return null
    }

    return entry.data
  } catch {
    return null
  }
}

function setCachedContent(slug: string, content: SkillContent): void {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    const cache: Record<string, { data: SkillContent; timestamp: number }> = raw
      ? JSON.parse(raw)
      : {}
    cache[slug] = { data: content, timestamp: Date.now() }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {}
}

export const useSkillsStore = defineStore('skills', () => {
  const allSkills = shallowRef<Skill[]>([])
  const searchQuery = shallowRef('')
  const activeCategory = shallowRef('All')
  const activeTab = shallowRef<'popular' | 'trending' | 'recent'>('popular')
  const currentPage = shallowRef(1)
  const loading = shallowRef(false)
  const loaded = shallowRef(false)
  const loadError = shallowRef<string | null>(null)
  const itemsPerPage = 12
  let loadPromise: Promise<void> | null = null

  // === Tag filter state ===
  const selectedTags = shallowRef<string[]>([])
  const tagMatchMode = shallowRef<'and' | 'or'>('or')

  const allTags = computed(() => {
    const tagSet = new Set<string>()
    for (const skill of allSkills.value) {
      for (const tag of skill.tags) {
        if (tag) tagSet.add(tag)
      }
    }
    return [...tagSet].sort()
  })

  function toggleTag(tag: string) {
    const idx = selectedTags.value.indexOf(tag)
    selectedTags.value =
      idx >= 0
        ? [...selectedTags.value.slice(0, idx), ...selectedTags.value.slice(idx + 1)]
        : [...selectedTags.value, tag]
  }

  function setTagMatchMode(mode: 'and' | 'or') {
    tagMatchMode.value = mode
  }

  function clearTagFilters() {
    selectedTags.value = []
  }

  const contentCache = ref<Record<string, SkillContent | null>>({})
  const contentLoading = ref<Record<string, boolean>>({})
  const contentError = ref<Record<string, string | null>>({})

  /**
   * Skill loading strategy (LobeHub-inspired):
   *
   * Skills come from THREE sources at runtime:
   *
   * 1. /content/skills-list.json — the repos in the maintainer's GitHub star list
   *    (Drakaniia/skilss), refreshed weekly by the update-skills-list workflow
   *    (or `bun run update:skills-list`). Falls back to the legacy community registry
   *    (/content/skills-registry.json) when the list file is missing or empty.
   *
   * 2. /skills-index.json — Locally installed skills via `grail index`.
   *    Written by the CLI to public/skills-index.json. May not exist (no CLI).
   *
   * 3. .agents/skills/ — Project-level skills (scanned at runtime via sourceType).
   *
   * The registry is ALWAYS available (committed to git). The local index is
   * optional — it adds project-installed skills on top.
   */
  const loadSkills = async (force = false): Promise<void> => {
    if (loaded.value && !force) return
    if (loadPromise && !force) return loadPromise

    loading.value = true
    loadError.value = null

    loadPromise = (async () => {
      try {
        // Phase 1: Load the curated GitHub list, falling back to the legacy registry
        const fetchCatalog = async (path: string): Promise<Skill[]> => {
          try {
            const resp = await fetch(path, { cache: 'no-cache' })
            if (resp.ok) {
              const data = (await resp.json()) as unknown
              return Array.isArray(data) ? (data as Skill[]) : []
            }
          } catch {
            // File may not exist in dev — that's fine
          }
          return []
        }
        let registry = await fetchCatalog('/content/skills-list.json')
        if (registry.length === 0) registry = await fetchCatalog('/content/skills-registry.json')

        // Phase 2: Load locally installed skills (optional)
        let local: Skill[] = []
        try {
          const localResp = await fetch('/skills-index.json', { cache: 'no-cache' })
          if (localResp.ok) {
            local = (await localResp.json()) as Skill[]
          }
        } catch {
          // No local install — fine
        }

        // Merge: registry first, local overrides by slug
        const registrySlugs = new Set(registry.map((s) => s.slug))
        const merged = [
          ...registry.map((s) => ({ ...s, sourceType: 'index' as const })),
          ...local
            .filter((s) => !registrySlugs.has(s.slug))
            .map((s) => ({ ...s, sourceType: 'global' as const })),
        ]

        if (merged.length > 0) {
          allSkills.value = merged
          loaded.value = true
        } else {
          throw new Error('No skills found from any source')
        }
      } catch (error) {
        loadError.value = error instanceof Error ? error.message : 'Failed to load skills'
      } finally {
        loading.value = false
        loadPromise = null
      }
    })()

    return loadPromise
  }

  const getSkillsByParentCategory = (parentCategory: string) => {
    return allSkills.value.filter((s) => s.parentCategory === parentCategory)
  }

  const getSkillBySlug = (slug: string) => {
    return allSkills.value.find((s) => s.slug === slug)
  }

  const getSkillContent = async (slug: string): Promise<SkillContent | null> => {
    if (contentCache.value[slug] !== undefined) {
      return contentCache.value[slug]
    }

    const cached = getCachedContent(slug)
    if (cached) {
      contentCache.value[slug] = cached
      return cached
    }

    const skill = getSkillBySlug(slug)
    if (!skill) {
      contentError.value[slug] = 'Skill not found'
      return null
    }

    if (skill.hasLocalContent) {
      try {
        const localPath = `/src/content/skills/${skill.parentCategory}/${slug}/SKILL.md`
        const response = await fetch(localPath)
        if (response.ok) {
          const markdown = await response.text()
          const content: SkillContent = {
            markdown,
            html: '',
          }
          contentCache.value[slug] = content
          setCachedContent(slug, content)
          return content
        }
      } catch {}
    }

    const [owner, repo] = skill.repoLink.split('/')
    if (!owner || !repo) {
      contentError.value[slug] = 'Invalid repository link'
      return null
    }

    contentLoading.value[slug] = true
    contentError.value[slug] = null

    try {
      const content = await fetchSkillContent(owner, repo, skill.skillPath, skill.branch)
      contentCache.value[slug] = content
      setCachedContent(slug, content)
      return content
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch skill content'
      contentError.value[slug] = message
      contentCache.value[slug] = null
      return null
    } finally {
      contentLoading.value[slug] = false
    }
  }

  const isContentLoading = (slug: string) => contentLoading.value[slug] || false
  const getContentError = (slug: string) => contentError.value[slug] || null

  const setSearchQuery = (query: string) => {
    searchQuery.value = query
    currentPage.value = 1
  }

  const setCategory = (category: string) => {
    activeCategory.value = category
    currentPage.value = 1
  }

  const setTab = (tab: 'popular' | 'trending' | 'recent') => {
    activeTab.value = tab
    currentPage.value = 1
  }

  const setPage = (page: number) => {
    currentPage.value = Math.max(1, Math.floor(page))
  }

  return {
    allSkills,
    loading,
    loaded,
    loadError,
    searchQuery,
    activeCategory,
    activeTab,
    currentPage,
    itemsPerPage,
    loadSkills,
    getSkillBySlug,
    getSkillsByParentCategory,
    getSkillContent,
    isContentLoading,
    getContentError,
    setSearchQuery,
    setCategory,
    setTab,
    setPage,
    // Tag filter exports
    allTags,
    selectedTags,
    tagMatchMode,
    toggleTag,
    setTagMatchMode,
    clearTagFilters,
  }
})
