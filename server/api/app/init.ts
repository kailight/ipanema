import type {
  Account,
  Config,
  Language,
  Page,
  Section
} from '#eve-core/shared/types'
import type { H3Event } from 'h3'

/**
 * Bootstrap payload for the app: site config, languages, pages, ordered
 * sections, plus the signed-in profile when there is one.
 *
 * The profile is resolved from the server session (securityLevel 9). The old
 * `Account_id` query parameter is honoured only at level 1, so a visitor cannot
 * claim an account by editing a request.
 */
export default defineEventHandler(async (event: H3Event) => {
  const params = await useParams(event)
  const Account_id = params?.Account_id

  let account: Account | undefined
  if (useStrictSecurity()) {
    account = await getSessionAccount(event)
  } else if (Account_id) {
    account = await findOne<Account>('accounts', { _id: Account_id })
  }

  const [config, languages, sections, pages] = await Promise.all([
    findOne<Config>('configs', { Source: session.APP_ID }),
    findMany<Language>('languages'),
    findMany<Section>('sections', { Source: session.APP_ID }),
    findMany<Page>('pages', { Source: session.APP_ID }),
  ])

  return {
    config,
    languages,
    sections,
    pages,
    account: account ? stripAccountSecrets(account) : null,
    // Generic client stores expect the key; this app keeps account management
    // inside each business rather than in a shared roster.
    accounts: [],
  }
})
