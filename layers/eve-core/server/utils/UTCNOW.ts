export default function UTCNOW() {

  let UTCsince = new Date()

  const TZ = -4;
  UTCsince.setTime( UTCsince.getTime() + TZ * 60 * 60 * 1000 )

  return UTCsince

}