import { computed, type Ref } from 'vue'
import { sortSitesForTab, type Site } from '@/stores/sites'
import { SEGMENT_LABELS, titleCase } from '@/components/sidebar/sidebarNav'
import { faviconUrl, formatNumber } from '@/lib/format'
import type {
  SitePreviewEntry,
  SitesHomeCategoryItem,
  SitesHomeGroupKey,
  SitesHomeLibraryItem,
  SitesHomeTool,
} from '@/types/sitesHome'

export const SITE_GROUP_META: Record<
  SitesHomeGroupKey,
  { name: string; description: string; accent: string; icon: string; route: string }
> = {
  ai: {
    name: 'AI',
    description: 'Chat, image, builders, automation, and model tools',
    accent: '#39ffb4',
    icon: 'sparkles',
    route: '/sites/ai',
  },
  design: {
    name: 'Design',
    description: 'Inspiration, fonts, icons, and design utilities',
    accent: '#ff5f8f',
    icon: 'palette',
    route: '/sites/design',
  },
  development: {
    name: 'Development',
    description: 'Hosting, CLI tools, UI libraries, and references',
    accent: '#7aa7ff',
    icon: 'code',
    route: '/sites/development',
  },
  watch: {
    name: 'Watch',
    description: 'Movies and anime shelves from the catalog',
    accent: '#ffd166',
    icon: 'play',
    route: '/sites/watch',
  },
  downloads: {
    name: 'Downloads',
    description: 'Software, games, VFX, and torrent references',
    accent: '#ff8c1a',
    icon: 'download',
    route: '/sites/downloads',
  },
}

const LIBRARY_DEFINITIONS: {
  id: string
  name: string
  route: string
  match: (haystack: string) => boolean
}[] = [
  {
    id: 'figma',
    name: 'Figma',
    route: '/sites/design/design-tools',
    match: (h) => h.includes('figma'),
  },
  {
    id: 'react',
    name: 'React',
    route: '/sites/development/ui-libraries',
    match: (h) => /\breact\b/.test(h) || h.includes('react.js') || h.includes('reactjs'),
  },
  {
    id: 'vue',
    name: 'Vue',
    route: '/sites/development/ui-libraries',
    match: (h) => /\bvue\b/.test(h) || h.includes('vue.js') || h.includes('nuxt'),
  },
  {
    id: 'tailwind',
    name: 'Tailwind',
    route: '/sites/development/ui-libraries',
    match: (h) => h.includes('tailwind'),
  },
  {
    id: 'github',
    name: 'GitHub',
    route: '/sites/development/repositories',
    match: (h) => h.includes('github'),
  },
  {
    id: 'vercel',
    name: 'Vercel',
    route: '/sites/development/cloud-hosting',
    match: (h) => h.includes('vercel') || h.includes('next.js') || h.includes('nextjs'),
  },
  {
    id: 'framer',
    name: 'Framer',
    route: '/sites/design/design-tools',
    match: (h) => h.includes('framer'),
  },
  {
    id: 'openai',
    name: 'OpenAI',
    route: '/sites/ai',
    match: (h) => h.includes('openai') || h.includes('gpt'),
  },
]

function formatCountLabel(value: number, noun: string) {
  const suffix = value === 1 ? noun : `${noun}s`
  return `${formatNumber(value)} ${suffix}`
}

function getPreviewName(site: Site) {
  return site.name.split(/\s[|-]\s/)[0]?.trim() || site.name
}

function getRouteLabel(slug: string | null) {
  if (!slug) return 'Sites'

  return SEGMENT_LABELS[slug] ?? titleCase(slug)
}

function siteHaystack(site: Site) {
  return [
    site.name,
    site.description,
    site.website,
    site.category,
    site.parentCategory,
    site.subcategory ?? '',
    ...(site.tags ?? []),
    ...site.platforms,
  ]
    .join(' ')
    .toLowerCase()
}

function isUiLibrary(site: Site) {
  return site.subcategory === 'ui-libraries' || site.category.toLowerCase() === 'ui library'
}

export function useSitesHomeCatalog(options: {
  sites: Ref<Site[]>
  previews: Ref<Record<string, SitePreviewEntry>>
}) {
  const tools = computed(() => {
    const bySlug = new Map<string, SitesHomeTool>()
    for (const site of options.sites.value) {
      const preview = options.previews.value[site.slug]
      if (!preview?.image || preview.fallback) continue
      bySlug.set(site.slug, {
        id: site.slug,
        slug: site.slug,
        name: getPreviewName(site),
        logo: faviconUrl(site.website, 128),
        coverImage: preview.image,
        coverImageSmall: preview.small || preview.image,
        category: getRouteLabel(site.subcategory || site.parentCategory),
        verified: site.verified,
        to: `/sites/${site.slug}`,
      })
    }
    return bySlug
  })

  function withPreviews(sites: Site[], limit: number) {
    const selected: SitesHomeTool[] = []
    for (const site of sites) {
      const tool = tools.value.get(site.slug)
      if (tool) selected.push(tool)
      if (selected.length === limit) break
    }
    return selected
  }

  const featuredTools = computed(() => {
    const sites = options.sites.value
    return withPreviews(
      [
        ...sites.filter((site) => site.featured),
        ...sortSitesForTab(
          sites.filter((site) => !site.featured),
          'popular',
        ),
      ],
      16,
    )
  })
  const trending = computed(() => sortSitesForTab(options.sites.value, 'trending'))
  const trendingTools = computed(() => withPreviews(trending.value, 8))
  const trendingUiLibraries = computed(() => withPreviews(trending.value.filter(isUiLibrary), 8))

  const categories = computed<SitesHomeCategoryItem[]>(() => {
    return (Object.keys(SITE_GROUP_META) as SitesHomeGroupKey[]).map((key) => {
      const meta = SITE_GROUP_META[key]
      const count = options.sites.value.filter((site) => site.parentCategory === key).length

      return {
        key,
        name: meta.name,
        description: meta.description,
        count,
        countLabel: formatCountLabel(count, 'tool'),
        accent: meta.accent,
        to: meta.route,
        icon: meta.icon,
      }
    })
  })

  const libraries = computed<SitesHomeLibraryItem[]>(() => {
    const sites = options.sites.value

    return LIBRARY_DEFINITIONS.map((definition) => {
      const count = sites.filter((site) => definition.match(siteHaystack(site))).length

      return {
        id: definition.id,
        name: definition.name,
        count,
        countLabel: formatCountLabel(count, 'tool'),
        to: definition.route,
      }
    })
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
  })

  return {
    featuredTools,
    trendingTools,
    trendingUiLibraries,
    categories,
    libraries,
  }
}
