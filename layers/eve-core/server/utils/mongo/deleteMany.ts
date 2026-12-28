let deleteMany = async<T>(collectionName:string, filter={}) => {

  try {
    let result = await db.collection(collectionName).deleteMany(filter)
    return result.deletedCount
  } catch(e) {
    console.error(e)
    return false
  }

}

export default deleteMany
