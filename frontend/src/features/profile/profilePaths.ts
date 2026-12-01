import type { ProfileTab } from './profile.types'

export function profileTabPath(userId: string, tab: ProfileTab): string {
  return `/profile/${encodeURIComponent(userId)}/${tab}`
}
