export type SavedProfile = {
  description: string
  image: string | null
}

export type ProfileEditValues = SavedProfile & {
  firstName: string
  lastName: string
}
