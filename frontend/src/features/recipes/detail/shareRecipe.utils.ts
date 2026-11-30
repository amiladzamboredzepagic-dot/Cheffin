export async function shareRecipe(
  title: string,
  url: string,
): Promise<'shared' | 'copied' | 'unavailable' | 'cancelled'> {
  try {
    if (navigator.share) {
      await navigator.share({ title, url })
      return 'shared'
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url)
      return 'copied'
    }
    return 'unavailable'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'cancelled'
    }
    console.error('Failed to share recipe:', error)
    return 'unavailable'
  }
}
