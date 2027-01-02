// Category URLs predate repositories whose slugs have the same name.
export function skillPath(slug: string) {
  return slug === 'skills' || slug === 'design' ? '/skills/repo/' + slug : '/skills/' + slug
}
