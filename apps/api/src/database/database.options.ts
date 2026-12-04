import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
export function databaseOptions(): DataSourceOptions {
 return {type:'postgres',url:process.env.DATABASE_URL ?? 'postgresql://tienda:tienda_dev@localhost:5432/tienda_vasquez',entities:[join(import.meta.dirname,'../**/*.entity{.js,.ts}')],migrations:[join(import.meta.dirname,'migrations/*{.js,.ts}')],migrationsTableName:'migrations',synchronize:false};
}
