let count = async<T>(collectionName:string, filter:any={}) => {

    try {
        let result = await db.collection(collectionName).countDocuments()
        return result
    } catch(e) {
        console.error(e)
        return false
    }

}

export default count
