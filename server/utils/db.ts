import mysql from 'mysql2/promise'

let pool: mysql.Pool | undefined
export function database() {
  const config = useRuntimeConfig()
  pool ||= mysql.createPool(config.databaseUrl)
  return pool
}
