import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveEmptyTenants1796400000001 implements MigrationInterface {
  name = 'RemoveEmptyTenants1796400000001';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DO $$ BEGIN
      IF to_regclass('public.tenants') IS NOT NULL THEN
        IF EXISTS (SELECT 1 FROM public.tenants) THEN
          RAISE EXCEPTION 'La tabla tenants contiene datos; respalda y migra esos datos antes de eliminarla';
        END IF;
        DROP TABLE public.tenants;
      END IF;
    END $$`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS tenants (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(255) NOT NULL, slug VARCHAR(100) NOT NULL UNIQUE, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
  }
}
