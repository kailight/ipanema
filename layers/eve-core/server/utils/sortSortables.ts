interface SortableLike {
  weight: number
}

export const sortSortables = (sortables:Array<SortableLike>) => {
  return sortables.sort( (a:any,b:any) => {
    return a.weight - b.weight
  })
}