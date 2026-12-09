# CHANGELOG

Catat tiap rilis. Tandai revisi dalam garansi dengan "Revisi garansi #1" atau "#2".

## Belum dirilis
- Dokumen perencanaan (SPEC, ARCHITECTURE, DECISIONS) dan kerangka infra dev (PostgreSQL via Docker Compose).
- Fondasi `apps/api` (NestJS 12 + TypeORM 1.1.4 + PostgreSQL schema `core`): migration `CreateCoreUsers`, `CreateAuthSessionsAndAuditLogs`, `CreateAccessTables`, serta seed peran/aplikasi/admin awal.
- Modul `auth` (JWT + refresh token `httpOnly` cookie dengan rotasi & deteksi reuse, wajib ganti password awal, rate limiting, account lockout), modul `audit` (`core.audit_logs`), modul `access` (backend `RolesGuard` & `AppAccessGuard`), manajemen pengguna dasar oleh admin (`/users`), dan pembaca konfigurasi tenant (`infra/tenants/<sekolah>/`).
- Fondasi `apps/web` (Nuxt 4.7.1 + Tailwind CSS v4 + Nitro API proxy): halaman `/login`, `/change-password`, `/` (Portal Aplikasi), `/admin/users` (manajemen pengguna, peran, dan pengecualian akses), serta branding dinamis dari konfigurasi tenant.
- Infrastruktur produksi dan dokumentasi operasional: `apps/api/Dockerfile`, `apps/web/Dockerfile`, `infra/docker/compose.prod.yml`, `infra/docker/Caddyfile`, `infra/scripts/new-tenant.sh`, `docs/DEPLOY.md`, `docs/MIGRATION-TO-CLIENT.md`, dan uji backup/restore.
