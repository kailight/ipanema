import fixObjectIds from "./fixObjectIds";

let findOne = async <T>(collectionName: string, filter: any = {}) => {

  try {
    let result = await db.collection(collectionName).findOne({ ...filter })
    if (result) return result as unknown as T

    // A string id that is not a valid ObjectId cannot match anything. Retrying
    // with a converted filter would only throw and log a cast error.
    const id = filter?._id
    if (typeof id === 'string' && !ObjectId.isValid(id)) return

    fixObjectIds(filter)
    result = await db.collection(collectionName).findOne(filter)
    return result as unknown as T
  } catch(e) {
    console.error(e)
  }

}


export default findOne
