export default function NOW(TZ='') {

  let Z:number=0
  if (TZ === 'MSK') {
    Z = 3
  }
  if (TZ === 'PC' || TZ === 'DR') {
    Z = -4
  }
  if (TZ === 'UTC' || TZ === 'GMT') {
    Z = 0
  }

  let NOW:Date|string = new Date()

  if (Z) {
    NOW.setTime( NOW.getTime() + Z * 60 * 60 * 1000 )
  }

  NOW = NOW.toISOString().split("T").join(' ').slice(0,19) as string

  return NOW

}