let findAll = async (collectionName:string) => {

  let data = await db.collection(collectionName).find({}).toArray()
  return data

}

export default findAll
