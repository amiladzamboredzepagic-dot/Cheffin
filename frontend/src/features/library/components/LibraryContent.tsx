import type { RecipeCollection } from '../../recipes/create/hooks/useMyCollectionsQuery'
import { useTranslation } from 'react-i18next'
import { SearchField } from '../../../components/ui/forms/SearchField'
import { Loading } from '../../../components/ui/feedback/Loading'
import { Content } from '../LibraryPage.styles'
import { LibraryCollectionsSection } from './LibraryCollectionsSection'
import { LibraryRecipesSection } from './LibraryRecipesSection'
import { LIBRARY_TAB, type LibraryTab } from './libraryTab'

interface LibraryContentProps {
  tab: LibraryTab
  search: string
  collections: RecipeCollection[]
  loading: boolean
  hasError: boolean
  isCollectionRoute: boolean
  onSearchChange: (search: string) => void
  selectedCollection: RecipeCollection | null
  onCollectionSelect: (collection: RecipeCollection) => void
  onCollectionClear: () => void
}

export function LibraryContent({
  tab,
  search,
  collections,
  loading,
  hasError,
  isCollectionRoute,
  onSearchChange,
  selectedCollection,
  onCollectionSelect,
  onCollectionClear,
}: LibraryContentProps) {
  const { t } = useTranslation()

  return (
    <Content
      role="tabpanel"
      id="library-panel"
      aria-labelledby={`library-tab-${tab}`}
    >
      {isCollectionRoute && loading ? (
        <Loading label={t('library.loadingCollections')} />
      ) : (
        <>
          {tab !== LIBRARY_TAB.RECIPES && !selectedCollection && (
            <>
              <SearchField
                value={search}
                onChange={onSearchChange}
                placeholder={t('library.searchCollections')}
              />
              <LibraryCollectionsSection
                collections={collections}
                search={search}
                loading={loading}
                hasError={hasError}
                onCollectionSelect={onCollectionSelect}
              />
            </>
          )}
          {(tab !== LIBRARY_TAB.COLLECTIONS || selectedCollection) && (
            <LibraryRecipesSection
              tab={tab}
              selectedCollection={selectedCollection}
              onCollectionClear={onCollectionClear}
            />
          )}
        </>
      )}
    </Content>
  )
}
