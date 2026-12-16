# SpendPilot AI

Copiloto financiero personal que permite registrar gastos, ingresos y recibos sin fricción desde un dashboard web o por WhatsApp usando Inteligencia Artificial, con recordatorios automáticos de vencimientos.

---

## 1. Arrancar el proyecto (1 solo comando)

### Requisitos
- Node.js 22+
- Base de datos PostgreSQL
- Variables configuradas en `backend/.env` (`DATABASE_URL`, `OPENAI_API_KEY`) y `frontend/.env` (`VITE_API_URL=http://localhost:3000/api/v1`)

### Instalación y ejecución
```bash
npm install
npm --prefix backend install
npm --prefix frontend install
npm --prefix backend exec prisma migrate dev
npm run dev
```

- **App web:** http://localhost:5173
- **API Swagger:** http://localhost:3000/docs

### Pruebas y verificación
```bash
npm run typecheck      # Verifica TypeScript estricto (cliente y servidor)
npm run test:backend   # Pruebas unitarias del backend (Jest)
npm run test:stale     # Prueba de respuestas en desorden
npm run test:e2e       # Prueba E2E completa en navegador (Playwright)
```

---

## 2. El problema

Personas con ingresos variables (freelancers, independientes y familias) pierden el control de sus gastos diarios y fechas de pago. Hoy anotan gastos en chats de WhatsApp consigo mismos, guardan recibos en papel o usan hojas de cálculo que abandonan por fricción. El resultado: horas perdidas cuadrando cuentas, recargos por olvidos y fugas de dinero en gastos hormiga.

---

## 3. Alcance del MVP vs. Post-MVP

| Incluido en este MVP | Queda para después (Post-MVP) |
| :--- | :--- |
| Dashboard web (React + Vite + Tailwind v4) con resumen, registro, filtros en URL y recibos. | Lectura de notas de voz y fotos de facturas (OCR/audio). |
| API REST en NestJS + Prisma + PostgreSQL documentada en Swagger. | Autenticación multiusuario con registro, login y roles. |
| Motor de IA (OpenAI + Zod) para interpretar gastos en lenguaje natural. | Exportación a CSV/PDF y metas de ahorro personalizadas. |
| Webhook de WhatsApp Cloud API + Cron Job diario de alertas de vencimiento. | Integración con open banking o extractos bancarios. |
| Pruebas unitarias (Jest), concurrencia y E2E (Playwright). | Despliegue multi-región y analítica histórica avanzada. |

---

## 4. Decisiones técnicas clave

- **Monorepo (`backend/`, `frontend/`, `shared/`):** centraliza el esquema de validación en `shared/schemas/transaction.schema.ts` para evitar reglas duplicadas.
- **Zod como fuente única de verdad:** el mismo esquema valida el formulario en React y el endpoint `POST /api/v1/transactions` en NestJS (`ZodValidationPipe`), devolviendo exactamente el mismo mensaje de error.
- **URL sincronizada de forma nativa:** `URLSearchParams` + `history.pushState` + evento `popstate` permiten compartir enlaces filtrados y usar el botón «Atrás» sin sobrecargar el proyecto con librerías extra.
- **Control de respuestas viejas:** `AbortController` combinado con un contador de secuencia garantiza que una búsqueda lenta nunca sobrescriba una más reciente.

---

## 5. Núcleo obligatorio: dónde se demuestra

| # | Requisito del núcleo | Dónde se demuestra |
| :--- | :--- | :--- |
| **1** | TypeScript estricto sin `any` ni `@ts-ignore` | `backend/tsconfig.json`, `frontend/tsconfig.app.json`, `backend/src/whatsapp/whatsapp.types.ts` y `npm run typecheck`. |
| **2** | Esquema de validación compartido (mismo mensaje en cliente y servidor) | `shared/schemas/transaction.schema.ts` usado en `frontend/src/App.tsx` y `backend/src/common/pipes/zod-validation.pipe.ts`. |
| **3** | Actualización optimista con reversión, aviso y fallo provocable | `frontend/src/App.tsx` + casilla **"Simular fallo del servidor"** (`x-simulate-error: true` en `backend/src/transactions/transactions.controller.ts`). |
| **4** | Filtros y paginación en la URL (compartible + botón «Atrás») | `frontend/src/App.tsx` (`readUrlFilters` / `writeUrlFilters` / `popstate`) y `GET /api/v1/transactions` en `backend/src/transactions/transactions.service.ts`. |
| **5** | Descarte de respuestas viejas + prueba en desorden | `frontend/src/utils/latest-request.ts` y `frontend/src/utils/latest-request.test.ts` (`npm run test:stale`). |
| **6** | Estados de carga, error y vacío | `frontend/src/App.tsx` (`tx-loading`, `tx-error` con reintento, `tx-empty`, `bills-loading`, `bills-error`, `bills-empty`). |
| **7** | Uso 100 % con teclado, foco visible y etiquetas | `frontend/src/App.tsx` (`<label htmlFor>`, enlace de salto y clase `FOCUS_RING` con `focus-visible:ring-2`). |
| **8** | Prueba E2E (Playwright) + levantar todo con 1 comando | `e2e/spendpilot.spec.ts`, `playwright.config.ts` (`npm run test:e2e`) y `package.json` (`npm run dev`). |

---

## 6. Uso de IA

- **Herramientas:** Gemini (apoyo en arquitectura, código base, pruebas y documentación) y OpenAI API (motor de lenguaje natural en `backend/src/ai/ai.service.ts`).
- **Qué propuso la IA y se corrigió:**
  1. **UUID inválido en pruebas:** la IA sugirió `11111111-1111-1111-1111-111111111111` en el frontend, pero la validación estricta RFC 4122 del backend lo rechazó con HTTP 400. Se corrigió a un UUID v4 válido (`11111111-1111-4111-8111-111111111111`) sincronizado con PostgreSQL.
  2. **Pantalla en blanco en Vite:** la IA importó tipos de TypeScript (`FormEvent`, `Bill`, `Transaction`) sin `import type`, lo que rompía la carga bajo `verbatimModuleSyntax`. Se corrigió usando importaciones de tipo explícitas.
