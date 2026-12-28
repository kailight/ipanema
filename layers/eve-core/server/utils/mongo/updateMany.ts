let updateMany = async <T>(collectionName:string, items:Array<any>) => {

  try {
    let ids = items.map(i => i._id)
    let insertedIds = []
    ids.forEach( (i,k) => ids[k] = new ObjectId(i))

    for (let index in items) {
      let item = items[index]
      item.updated_at = new Date().toISOString()
      let id = typeof item._id === 'string' ? new ObjectId(item._id) : item._id
      let result
      try {
        if (item._id) {
          result = await db.collection(collectionName).updateOne({ _id : id }, { $set: item } )
        } else {
          result = await db.collection(collectionName).insertOne(item)
          insertedIds.push(result.insertedId)
        }
      } catch (e) {
        delete item._id
        result = await db.collection(collectionName).replaceOne( { _id : id }, item )
        console.info('result3', result);
      }
      // console.info(`updateMany result for ${collectionName}`, result)
    }
    let recordsIds = [...ids, ...insertedIds]
    console.info(recordsIds);
    const records = await findMany(collectionName, { _id: { $in: recordsIds } } ) as unknown as Array<T>
    console.info('records', records);

    return records
  } catch(e) {
    console.error(e)
    return false
  }

}

export default updateMany
