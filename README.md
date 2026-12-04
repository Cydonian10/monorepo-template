# Tienda Vasquez

Monorepo con pnpm. Actualmente incluye una API base con NestJS 12 y Fastify.

## Estructura

```text
apps/      # Aplicaciones
packages/  # Paquetes compartidos
```

## Requisitos

- Node.js
- pnpm 11.6.0 (`corepack enable` si pnpm aún no está disponible)
- Docker y Docker Compose para la base de datos local

## Empezar

```bash
pnpm install
```

```bash
pnpm install
pnpm dev:api
```

La API inicia en `http://localhost:3000`. `GET /` devuelve un mensaje de bienvenida. Agrega futuras aplicaciones dentro de `apps/` y paquetes compartidos dentro de `packages/`; pnpm los detectará automáticamente.

## Base de datos local

Desde la raíz del proyecto, inicia PostgreSQL con:

```bash
docker compose up -d
```

La conexión local es `postgresql://tienda:tienda_dev@localhost:5432/tienda_vasquez`. Las credenciales son solo para desarrollo. La base persiste en un volumen de Docker. Aplica las migraciones desde la raíz después de iniciar PostgreSQL:

```bash
pnpm migration:run
```

Las migraciones se ejecutan manualmente; `pnpm migration:show`, `migration:create`, `migration:generate` y `migration:revert` también están disponibles. La migración de eliminación de `tenants` se detiene si encuentra filas, para no borrarlas.

Para detener el contenedor conservando los datos:

```bash
docker compose down
```

La API se conecta a PostgreSQL mediante TypeORM.

## Autenticación

La API usa TypeORM y PostgreSQL. Copia `apps/api/.env.example` a `apps/api/.env` y configura `JWT_SECRET` con al menos 32 caracteres aleatorios. La API lee `.env` desde su directorio de trabajo. El acceso con Google necesita `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`, y debe registrar `http://localhost:3000/auth/oidc/google/callback` como URI de redirección autorizada en Google. `APP_URL` debe coincidir exactamente con el origen web. En producción utiliza HTTPS y configura `NODE_ENV=production`.

El registro crea usuarios con rol `CLIENTE`. El rol `ADMIN` se asigna mediante administración de la base de datos. La sesión se guarda en una cookie HttpOnly; los endpoints son `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` y `GET /auth/oidc/google/login`. La web de desarrollo usa `http://localhost:3000` como API.


Para enviar correos configura `RESEND_API_KEY` y `MAIL_FROM` en `apps/api/.env`. En desarrollo, sin ambas variables se registran los correos en el log. Los enlaces de recuperación y verificación utilizan almacenamiento en memoria y dejan de ser válidos al reiniciar; antes de usar estas funciones en producción se necesita almacenamiento persistente.
