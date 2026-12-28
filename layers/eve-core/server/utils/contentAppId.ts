/** Business/content scope (TL/TG/TA), resolved from the deployment's `APP_ID`. */
export default function contentAppId() {
  return session.source?.appId || session.APP_ID || process.env.APP_ID || 'app'
}
