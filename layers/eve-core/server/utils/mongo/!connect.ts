import { Db, MongoClient } from 'mongodb'

// Store on globalThis so every module instance in the process shares one
// connection, including HMR reloads and any app layer extending eve-core.
const g = globalThis as typeof globalThis & {
    __eve_db?: Db
    __eve_mongo_client?: MongoClient
}

// Honour the deployment env (the seed uses the same variables). The defaults
// keep a local Mongo working without a .env file.
const host = process.env.DB_HOST || '127.0.0.1'
const port = process.env.DB_PORT || '27017'
const uri = `mongodb://${host}:${port}`
const databaseName = process.env.DB_DATABASE || 'somatrix'

console.info('Mongo DB -- using URI', uri)

let connected = Boolean(g.__eve_db)

const connect = async (): Promise<Db> => {
    console.info('mongo.connect()')

    if (g.__eve_db) {
        connected = true
        return g.__eve_db
    }

    try {
        const mongoClient = new MongoClient(uri, {
            serverSelectionTimeoutMS: 3000
        })

        await mongoClient.connect()
        g.__eve_mongo_client = mongoClient
        g.__eve_db = mongoClient.db(databaseName)
        connected = true

        console.info('Connected to mongo database at ' + uri)
        return g.__eve_db
    } catch (e: any) {
        connected = false
        console.error(`\n❌ FATAL: Failed to connect to MongoDB at ${uri}`)
        console.error(`Reason: ${e?.message || e}\n`)

        if (import.meta.dev) {
            throw createError({
                statusCode: 503,
                statusMessage: 'MongoDB Connection Failed on Boot',
                message: `Could not connect to MongoDB at ${uri}. (${e?.message})`
            })
        }

        process.exit(1)
    }
}

// Getter or Proxy so `db.collection(...)` always reads `globalThis.__eve_db`
const db = new Proxy({} as Db, {
    get(_, prop: keyof Db) {
        if (!g.__eve_db) {
            throw createError({
                statusCode: 503,
                statusMessage: 'Database not initialized',
                message: 'MongoDB db accessed before connect() completed.'
            })
        }
        const value = g.__eve_db[prop]
        return typeof value === 'function' ? value.bind(g.__eve_db) : value
    }
})

export { connected, connect, db }
