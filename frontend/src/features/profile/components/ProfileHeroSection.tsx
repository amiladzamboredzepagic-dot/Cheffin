import { SectionIntroduction } from '../../../components/ui/layout/SectionIntroduction'
import { useTranslation } from 'react-i18next'
import { ProfileHero } from '../ProfilePage.styles'

export function ProfileHeroSection({
  isOwnProfile = true,
}: {
  isOwnProfile?: boolean
}) {
  const { t } = useTranslation()

  return (
    <ProfileHero
      direction="column"
      align="flex-start"
      justify="center"
      gap={1}
      aria-labelledby="profile-page-title"
    >
      <SectionIntroduction
        eyebrow={t(isOwnProfile ? 'profile.eyebrow' : 'profile.creatorEyebrow')}
        title={t(
          isOwnProfile ? 'profile.bannerTitle' : 'profile.creatorBannerTitle',
        )}
        titleId="profile-page-title"
        titleLevel="h1"
      />
    </ProfileHero>
  )
}
