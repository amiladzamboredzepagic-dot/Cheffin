export const PROFILE_TABS = {
  recipes: 'recipes',
  collections: 'collections',
  following: 'following',
  followers: 'followers',
  settings: 'settings',
} as const

export const PROFILE_TAB_VALUES = Object.values(PROFILE_TABS)

export type ProfileTab = (typeof PROFILE_TABS)[keyof typeof PROFILE_TABS]

export function isProfileTab(tab: string | undefined): tab is ProfileTab {
  return tab !== undefined && PROFILE_TAB_VALUES.some((value) => value === tab)
}
