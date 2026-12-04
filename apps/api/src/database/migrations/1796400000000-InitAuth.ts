import type { MigrationInterface, QueryRunner } from 'typeorm';
export class InitAuth1796400000000 implements MigrationInterface {
 name='InitAuth1796400000000';
 async up(q:QueryRunner):Promise<void> {
  await q.query(`CREATE TYPE user_role_enum AS ENUM ('ADMIN', 'CLIENTE')`);
  await q.query(`CREATE TABLE users (id uuid PRIMARY KEY, email varchar(254) NOT NULL UNIQUE, password_hash varchar NOT NULL, role user_role_enum NOT NULL DEFAULT 'CLIENTE', email_verified boolean NOT NULL DEFAULT false, is_active boolean NOT NULL DEFAULT true, session_version integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now())`);
  await q.query(`CREATE TABLE persons (id uuid PRIMARY KEY, user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, name varchar(120) NOT NULL, "lastName" varchar(120), phone varchar(30), document varchar(50), "birthDate" date, residence varchar(200))`);
  await q.query(`CREATE TABLE external_identities (provider varchar(255) NOT NULL, provider_user_id varchar(255) NOT NULL, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(provider,provider_user_id), UNIQUE(provider,user_id))`);
  await q.query(`CREATE TABLE auth_oidc_flows (id varchar(64) PRIMARY KEY, kind varchar(20) NOT NULL, data jsonb NOT NULL, expires_at timestamptz NOT NULL)`);
  await q.query(`CREATE INDEX "IDX_oidc_flow_expiry" ON auth_oidc_flows(expires_at)`);
 }
 async down(q:QueryRunner):Promise<void> {
  await q.query('DROP TABLE auth_oidc_flows');await q.query('DROP TABLE external_identities');await q.query('DROP TABLE persons');await q.query('DROP TABLE users');await q.query('DROP TYPE user_role_enum');
 }
}
