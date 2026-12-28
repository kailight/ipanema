import type {
  Config, H3Event
} from "#eve-core/shared/types";
import {
  MAX_EMAIL_ADDRESSES,
  checkEmailList,
  isValidEmail,
  normalizeEmailList,
} from "#eve-core/shared/utils/email";

export default defineEventHandler( async (H3Event:H3Event) => {
  const account = await requirePermission(H3Event, 'config', 'edit')
  const params = await useParams(H3Event) as any;

  console.info('dashboard/config/emailing/update', params);

  const _config:Config = session.config
  if (!_config) {
    Err('Config not found', H3Event)
  }

  const emailing = params.emailing || params

  // Same limits as the admin panel: a short comma-separated list for CC/BCC and
  // a single address for the test-message recipient.
  for (const [field, value] of [['CC', emailing.cc], ['BCC', emailing.bcc]] as const) {
    const check = checkEmailList(value)
    if (check.tooMany) {
      Err('Too many email addresses', H3Event, [MAX_EMAIL_ADDRESSES], { statusCode: 400 })
    }
    if (check.invalid.length) {
      console.warn(`dashboard/config/emailing/update: invalid ${field} address`, check.invalid)
      Err('Invalid email address', H3Event, [], { statusCode: 400 })
    }
  }

  const testRecipient = String(emailing.testRecipient || '').trim()
  if (testRecipient && !isValidEmail(testRecipient)) {
    Err('Invalid email address', H3Event, [], { statusCode: 400 })
  }

  _config.emailing = _config.emailing || {}
  _config.emailing.cc = normalizeEmailList(emailing.cc)
  _config.emailing.bcc = normalizeEmailList(emailing.bcc)
  if (typeof emailing.testRecipient === 'string') {
    _config.emailing.testRecipient = testRecipient
  }

  const config:Config = await updateOne<Config>('configs', _config )
  session.config = config

  await writeLog({
    account,
    entity: 'config',
    action: 'edit',
    data: { section: 'emailing' },
    pattern: 'updated the emailing config',
  })

  return {
    success: true,
    emailing: config.emailing
  }

})
