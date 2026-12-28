/**
 * Public origin of the current request, e.g. "https://example.com".
 *
 * Dashboard cards use it to build absolute links to pages and articles.
 * Works on both the server (request URL) and the client (window location).
 */
export default function useBaseUrl() {
  const url = useRequestURL()
  return url.origin
}
