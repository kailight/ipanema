import { H3Event } from "h3";

export default async function useLanguage(event:H3Event):Promise<'en'|'es'> {
  let language = 'en'

  try {
    const userCookies = JSON.parse(getUserCookie(event) || '')?._data
    if (userCookies) {
      language = userCookies.language || 'en'
    }
  } catch {}

  console.info('language', language)
  return language
  
}