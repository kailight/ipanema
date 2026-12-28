import crypto from 'crypto'

import type { Account, ID } from "#eve-core/shared/types"
import type { H3Event } from "h3";

const rand = (min:number, max:number) => {
  return Math.round(Math.random() * (max - min)) + min;
}

const pick = (arr:Array<any>) => {
  return arr[rand(0,arr.length-1)]
}

const hash = (str:string, salt:string) => {

  const md5Hasher = crypto.createHmac("md5", salt);
  const hash = md5Hasher.update(str).digest("hex");
  // console.log(hash); // 1c211d131453e023d101c40f2c3372e0
  return hash

}

/**
 * Picks a random date in range of 2 strings
 * @param from
 * @param to
 */
const randomDate = (from:string|Date, to:string|Date) => {
  const fromDate = new Date(from)
  const toDate   = new Date(to)
  return new Date(fromDate.getTime() + Math.random() * (toDate.getTime() - fromDate.getTime()));
}


/**
 * Converts mongo ObjectId to string
 * @param propertyValue
 */
const fixId = (propertyValue: any) => {
  if (propertyValue instanceof ObjectId) {
    return propertyValue.toString()
  }
  return propertyValue
}

const createPasswordCharset = () => {
  const uppercaseLetters = new Array(26).fill(0).map( (v,i) => {
    return i+65
  })
  const lowercaseLetters = new Array(26).fill(0).map( (v,i) => {
    return i+97
  })
  const digits = new Array(10).fill(0).map( (v,i) => {
    return i+48
  })

  return uppercaseLetters.concat(lowercaseLetters).concat(digits)
}
const passwordCharset = createPasswordCharset()

const generatePassword = () => {

  const chars = []
  for (let i=0; i<9; i++) {
    chars.push( String.fromCharCode(pick(passwordCharset)) )
  }
  return chars.join('')

}

const generateOrderLink = (id:string) => {
  
  if (!id) {
    throw 'No id'
  }

  return id+'-'+generatePassword()

}


/**
 * Reads the persisted user store cookie.
 * Persisted stores are keyed by APP_ID (for example `TG-user-store`), while
 * older sessions and tests may still use the unprefixed name.
 */
const getUserCookie = (event:H3Event) => {
  const appId = process.env.APP_ID
  const names = [
    ...(appId ? [`${appId}-user-store`] : []),
    'user-store',
    'DEV-user-store',
  ]
  for (const name of names) {
    const value = getCookie(event, name)
    if (value) return value
  }
  return undefined
}

/**
 * Resolves the signed-in account. Returns undefined when there is no session
 * or it cannot be read.
 *
 * At securityLevel 9 the account comes from the server-side session and the
 * browser cookie is just an opaque token. At level 1 the legacy behaviour is
 * kept: the account id is read from the persisted user-store cookie.
 */
const getSessionUser = async (event:H3Event) => {
  if (useStrictSecurity()) {
    return await getSessionAccount(event)
  }

  const cookie = getUserCookie(event)
  if (!cookie) return undefined

  try {
    const user_cookie = JSON.parse(cookie)
    const user_id = user_cookie?._data?._id
    if (!user_id) return undefined
    return await findOne<Account>('accounts', { _id: user_id })
  } catch (e) {
    return undefined
  }
}

const isAuthorized = async (event:H3Event, role:'developer'|'admin'|'manager'|'transport') => {
  const user = await getSessionUser(event)

  console.info('user', user)

  const _roles:Array<string> = [
    'user',
    'transport',
    'manager',
    'admin',
    'developer'
  ]

  console.info(_roles.indexOf(user?.role), _roles.indexOf(role) )

  if ( !user || _roles.indexOf(user?.role) < _roles.indexOf(role) ) {
    return false
  }
  return true

}


export {
  rand,
  pick,
  randomDate,
  hash,
  generatePassword,
  generateOrderLink,
  getUserCookie,
  getSessionUser,
  isAuthorized
}
