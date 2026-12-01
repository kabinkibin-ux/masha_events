export const eventCategories = [
  {
    slug: 'weddings',
    aliases: ['Weddings', 'Wedding Events'],
    title: 'Weddings',
  },
  {
    slug: 'corporate-events',
    aliases: ['Corporate Events'],
    title: 'Corporate Events',
  },
  {
    slug: 'private-events',
    aliases: ['Private Events', 'Private Celebrations'],
    title: 'Private Events',
  },
  {
    slug: 'birthday-parties',
    aliases: ['Birthday Parties', 'Birthday Celebrations'],
    title: 'Birthday Parties',
  },
  {
    slug: 'social-events',
    aliases: ['Social Events'],
    title: 'Social Events',
  },
  {
    slug: 'premium-catering',
    aliases: ['Premium Catering'],
    title: 'Premium Catering',
  },
]

export function eventCategoryPath(title) {
  const category = eventCategories.find((item) => item.aliases.includes(title))
  return category ? `/events/${category.slug}` : '/events'
}
