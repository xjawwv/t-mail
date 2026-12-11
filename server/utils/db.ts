import mysql from 'mysql2/promise'

let pool: mysql.Pool | undefined
export function database() {
  const config = useRuntimeConfig()
  pool ||= mysql.createPool({ uri: config.databaseUrl, allowPublicKeyRetrieval: true })
  return pool
}
