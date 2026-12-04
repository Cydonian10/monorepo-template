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

## Empezar

```bash
pnpm install
```

```bash
pnpm install
pnpm dev:api
```

La API inicia en `http://localhost:3000`. `GET /` devuelve un mensaje de bienvenida. Agrega futuras aplicaciones dentro de `apps/` y paquetes compartidos dentro de `packages/`; pnpm los detectará automáticamente.
