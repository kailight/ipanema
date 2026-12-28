const _session:Record<'config'|'source'|'maxOrderId'|'Hub'|'APP_ID',any> = {
  config: {},
  source: null,
  APP_ID: undefined,
  // Hub: new UserHub()
}
const dataStorage = useStorage('data')

const handler = {
  get(target:any, prop:string) {
    // console.info('getting',prop);
    // console.info('target',target);
    if (prop in target) {
      return target[prop];
    }
    console.error('Invalid property accessed!', prop)
  },
  set(target:any, prop:string, value:any) {
    // console.info(`setting ${prop} to`, value );
    if (prop === 'APP_ID') {
      target[prop] = value
      return true
    }
    if (prop === 'config') {
      target[prop] = value
      return true
    }
    if (prop === 'source') {
      target[prop] = value
      return true
    }
    if (prop === 'google') {
      target[prop] = value
      return true
    }
    if (prop === 'Hub') {
      console.error('Hub is only initialized on Server start')
      return false
    }
    console.error('Can only save *config*, *source* or *APP_ID* to session')
    return false
  }
};

const sessionProxy:Record<'config'|'source'|`Hub`|'APP_ID',any> = new Proxy(_session, handler);

const sessionSingletonFactory = () => sessionProxy

export const session = sessionSingletonFactory()
