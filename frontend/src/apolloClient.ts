import { ApolloClient, InMemoryCache } from '@apollo/client'
import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { ErrorLink } from '@apollo/client/link/error'
import { HttpLink } from '@apollo/client/link/http'
import { SetContextLink } from '@apollo/client/link/context'
import { from, throwError } from 'rxjs'
import { switchMap } from 'rxjs/operators'
import { API_ENDPOINTS } from './constants/apiEndpoints'

const httpLink = new HttpLink({
  uri: API_ENDPOINTS.graphql,
  credentials: 'include',
})

type TokenGetter = () => string | null
type AccessTokenRefresher = () => Promise<string | null>

let getAccessToken: TokenGetter = () => null
let refreshAccessToken: AccessTokenRefresher | null = null
let refreshInProgress: Promise<string | null> | null = null

export const setAccessTokenGetter = (getter: TokenGetter): void => {
  getAccessToken = getter
}

export const setAccessTokenRefresher = (
  refresher: AccessTokenRefresher | null,
): void => {
  refreshAccessToken = refresher
}

const refreshAccessTokenOnce = (): Promise<string | null> => {
  if (!refreshAccessToken) return Promise.resolve(null)
  if (!refreshInProgress) {
    refreshInProgress = refreshAccessToken().finally(() => {
      refreshInProgress = null
    })
  }
  return refreshInProgress
}

const authLink = new SetContextLink((prevContext) => {
  const token = getAccessToken()
  const existingHeaders =
    (prevContext as { headers?: Record<string, string> }).headers || {}

  return {
    headers: {
      ...existingHeaders,
      authorization: token ? `Bearer ${token}` : '',
    },
  }
})

const authErrorLink = new ErrorLink(({ error, operation, forward }) => {
  if (
    !CombinedGraphQLErrors.is(error) ||
    operation.getContext().authRetry ||
    !getAccessToken() ||
    !error.errors.some(
      (graphQLError) => graphQLError.message === '401: Unauthorized',
    )
  ) {
    return
  }

  operation.setContext({ authRetry: true })
  return from(refreshAccessTokenOnce()).pipe(
    switchMap((token) =>
      token ? forward(operation) : throwError(() => error),
    ),
  )
})

export const apolloClient = new ApolloClient({
  link: authErrorLink.concat(authLink).concat(httpLink),
  cache: new InMemoryCache(),
})
