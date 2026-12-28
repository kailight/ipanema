/**
 * `countDocuments` with the same ObjectId fix-up as the other helpers.
 * (`count` in this folder ignores its filter and is kept for old callers.)
 */
export default async function countDocuments (collectionName: string, filter: any = {}) {
  try {
    fixObjectIds(filter)
    return await db.collection(collectionName).countDocuments(filter)
  } catch (error) {
    console.error('countDocuments failed', error)
    return 0
  }
}
