import { H3Event } from "h3";

const decodeJSONObject = (json: Object) => {
  for (let key in json) {
    if (json.hasOwnProperty(key)) {
      if (typeof json[key] === "string") {
        console.info('json[key]', json[key])
        json[key] = JSON.parse(json[key]);
      }
    }
  }
}

export default async function useParams<T extends Record<string, any> = Record<string, any>>(
  event: H3Event
): Promise<T> {
  if (event.method === 'GET' || event.method === 'HEAD') {
    return getQuery(event) as T
  }
  const body = await readBody(event)
  return (body ?? {}) as T
}