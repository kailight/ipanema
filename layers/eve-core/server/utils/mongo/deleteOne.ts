let deleteOne = async<T>(collectionName:string, item:any) => {

  try {
    let id = new ObjectId(''+item._id)
    let result = await db.collection(collectionName).deleteOne({ _id : id } )
    if (!result.deletedCount) {
      return false
    }
    return true
  } catch(e) {
    console.error(e)
    return false
  }

}

export default deleteOne
