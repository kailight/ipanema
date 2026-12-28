let createMany = async <T>(collectionName:string, items:Array<T>) => {
  console.info(collectionName,items);

  try {
    items.forEach( (item:T) => {
      fixObjectIds(item)
      if (!item.created_at) {
        item.created_at = NOW('DR')
      }
    })
    let result = await db.collection(collectionName).insertMany(items)

    const ids = []
    for ( let i in result.insertedIds ) {
      ids.push( result.insertedIds[i] )
    }

    let fullData = await db.collection(collectionName).find( { _id: { $in: ids } } ).toArray()
    return fullData as unknown as T[]

  } catch(e) {
    console.error(e)
    throw new Error(`Failed to createMany ${collectionName}`)
  }

}

export default createMany