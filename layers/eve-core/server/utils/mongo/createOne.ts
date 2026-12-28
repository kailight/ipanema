const toObjectIds = (object: Object) => {
  for (let prop in object) {
    if (prop === 'id') {
      continue
    }
    // Only fields whose name actually ends in `_id` are object ids. Comparing
    // `indexOf('_id')` to `length - 3` also matched short names such as `at`,
    // which turned timestamps into (invalid) ObjectIds.
    if (prop.length < 3 || prop.indexOf('_id') != prop.length - 3) {
      continue
    }
    // @ts-ignore
    const value = object[prop]
    if (typeof value === 'string' && ObjectId.isValid(value)) {
      // @ts-ignore
      object[prop] = new ObjectId(value)
    }
  }
}

let createOne = async<T>(collectionName:string, item:any) => {

  try {
    toObjectIds(item)
    if (!item.created_at) item.created_at = NOW('DR')
    let result = await db.collection(collectionName).insertOne(item)
    let fullData = await db.collection(collectionName).findOne( { _id : result.insertedId } )
    return fullData as unknown as T
  } catch(e) {
    console.error(e)
    return
  }

}

export default createOne
