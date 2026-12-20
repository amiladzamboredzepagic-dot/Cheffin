import {
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { UserAvatar } from '../../../components/ui/UserAvatar'
import type { ProfileConnectionUser } from '../profile.types'

export function ProfileUserList({
  users,
  onSelectUser,
}: {
  users: ProfileConnectionUser[]
  onSelectUser: (userId: string) => void
}) {
  const { t } = useTranslation()

  return (
    <List disablePadding sx={{ mt: 2 }}>
      {users.map((user) => {
        const displayName =
          [user.firstName, user.lastName].filter(Boolean).join(' ') ||
          t('profile.defaultName')

        return (
          <ListItem key={user.id} disablePadding divider>
            <ListItemButton onClick={() => onSelectUser(user.id)}>
              <ListItemAvatar>
                <UserAvatar
                  firstName={user.firstName}
                  lastName={user.lastName}
                  imageUrl={user.profileImage}
                  size={48}
                />
              </ListItemAvatar>
              <ListItemText
                primary={displayName}
                secondary={t('profile.homeCook')}
              />
            </ListItemButton>
          </ListItem>
        )
      })}
    </List>
  )
}
