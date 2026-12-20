import type { ProfileTab } from './profileTabs'

export function profileTabPath(userId: string, tab: ProfileTab): string {
  return `/profile/${encodeURIComponent(userId)}/${tab}`
}
