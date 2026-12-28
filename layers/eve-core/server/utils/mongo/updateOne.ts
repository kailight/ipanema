let updateOne = async <T>(collectionName: string, item: any) => {
  try {
    const payload = { ...item }
    delete payload._id
    payload.updated_at = new Date().toISOString()
    fixObjectIds(payload)

    const candidates: any[] = [item._id]
    if (typeof item._id === 'string' && ObjectId.isValid(item._id)) {
      candidates.push(new ObjectId(item._id))
    }

    let result: any
    let matchedId: any = item._id

    for (const candidate of candidates) {
      const attempt = await db.collection(collectionName).updateOne({ _id: candidate }, { $set: payload })
      result = attempt
      if (attempt?.matchedCount) {
        matchedId = candidate
        break
      }
    }

    item._id = matchedId

    if (result?.modifiedCount) {
      return { ...payload, _id: matchedId } as T
    }
    return
  } catch (e) {
    console.error(e)
    return
  }
}

export default updateOne
