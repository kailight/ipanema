export default function fixObjectIds (object: Record<string, any>) {
  for (let prop in object) {
    let val:any = object[prop] as any
    if (prop === '_id' && typeof val === 'string') {
      object[prop] = new ObjectId(val)
    }
    else if ( (prop.indexOf('_id') == prop.length-3) && prop.length >= 3) {
      if (typeof val === 'string') {
        console.info('prop',prop)
        object[prop] = new ObjectId(val)
      }
    }
  }
}
