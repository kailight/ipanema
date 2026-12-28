let findMany = async <T>(collectionName:string, filter = {}, limit=1000, sortBy={}, projection: Record<string,boolean>|undefined=undefined, skip=0) => {

  fixObjectIds(filter)

  let data = await db.collection(collectionName).find(filter).skip(skip).limit(limit).sort(sortBy).project(projection).toArray() as unknown as T[] || []
  return data
}

export default findMany

