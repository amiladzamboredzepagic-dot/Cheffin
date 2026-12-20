export type SavedProfile = {
  description: string
  image: string | null
}

export type ProfileEditValues = SavedProfile & {
  firstName: string
  lastName: string
}

export interface ProfileConnectionUser {
  id: string
  firstName: string | null
  lastName: string | null
  profileImage: string | null
}
