# Cabal GT — instrucciones para agentes

Comparador de precios y alternativas de productos en Guatemala. Monorepo pnpm; frontend Next.js, API Hono, PostgreSQL en Supabase y despliegues separados en Cloudflare Workers.

## Selección de contexto
- **Web**. Usa [frontend-architecture](.agents/skills/frontend-architecture/SKILL.md) para diseñar, implementar o revisar rutas, interfaz, SEO o consumo de la API en `apps/web/`.
- **API, contratos y datos**. Usa [backend-architecture](.agents/skills/backend-architecture/SKILL.md) para diseñar, implementar o revisar `apps/api/`, `packages/contracts/` o `supabase/`. Añade [backend-implementation](.agents/skills/backend-implementation/SKILL.md) cuando escribas o modifiques código ejecutable o pruebas de `apps/api/`. Excluye esta última en diseño, revisión sin cambios y migraciones SQL aisladas.
- **Código fuente**. Añade [clean-code](.agents/skills/clean-code/SKILL.md) cuando implementes, refactorices o revises código fuente TypeScript de las apps o de sus paquetes compartidos. Una consulta de sintaxis, una edición de documentación o una migración SQL aislada no requieren esta skill.
- **Referencia de Hono**. Consulta [hono](.agents/skills/hono/SKILL.md) cuando necesites verificar una API, un comando o un ejemplo de Hono. Una mención a Hono por sí sola no requiere consultar la guía. En Cabal GT prevalecen este archivo, los contratos del proyecto y las skills de arquitectura de la capa correspondiente. Usa pnpm y los scripts del repo. Omite ejemplos que instalen herramientas ajenas al alcance, conecten la web por RPC a tipos internos de la API o cambien el stack acordado.
- Combina las guías de web y API si diseñas, modificas o revisas ambas capas. Si cambias un contrato, localiza sus consumidores y revisa su compatibilidad, aunque no todos necesiten cambios. Inspecciona primero los archivos afectados y sus dependencias directas.
- Cuando la tarea requiera documentación actual de una biblioteca, framework, CLI o servicio, comprueba la versión del repo y usa Context7 si está disponible. Resuelve el ID salvo que el usuario ya lo haya dado y consulta cada concepto por separado. Si falta acceso o cobertura, usa la documentación oficial. Para refactorizaciones, revisiones y reglas de negocio, parte del código y los contratos existentes.

## Reglas globales
- Respeta el alcance solicitado y los patrones existentes. No hagas refactorizaciones, cambios de stack ni instalaciones ajenas a la tarea.
- Código y nombres en inglés; interfaz en español de Guatemala. TypeScript estricto, pnpm y lockfile versionado. Sin secretos en código, logs o Git.
- `packages/contracts` contiene contratos HTTP públicos y esquemas Zod, no lógica de negocio ni entidades de persistencia. Las apps no importan código interno entre sí.
- Prioriza el plan gratuito. No actives servicios de pago, despliegues, migraciones remotas ni cambios destructivos sin autorización explícita.
- Fase actual: frontend y backend. No implementes scraping, matching ML, embeddings, colas ni microservicios por iniciativa propia.

## Flujo obligatorio
1. Inspecciona estructura, scripts, dependencias, contratos y cambios locales pertinentes; no sobrescribas trabajo ajeno.
2. Define el cambio mínimo; si modifica varias capas o contratos, formula un plan breve antes de editar.
3. Implementa con pruebas proporcionales al riesgo. Ejecuta los scripts existentes de lint, typecheck, test y build que correspondan al alcance. Si faltan, indícalo; no inventes resultados.
4. Entrega resumen de cambios, verificaciones ejecutadas y fallidas, riesgos o decisiones pendientes. No declares completada una tarea con fallos relevantes sin resolver o explicar.

## Orquestación de agentes

El agente principal orquesta el flujo completo cuando se implementa un cambio de contrato HTTP público, esquema o migración, autenticación o permisos, o una funcionalidad que coordina varias capas o módulos. Las tareas localizadas, las ediciones de documentación y las revisiones de solo lectura se atienden con el flujo general, salvo que el usuario pida delegarlas.

1. Define el alcance, los archivos o módulos afectados, los criterios de aceptación y las verificaciones obligatorias según el riesgo y el estado del repo.
2. Delega la implementación a `developer`. Solo ese agente edita código de producción en este flujo.
3. Cuando la implementación esté lista, ejecuta `code_reviewer` y `qa_engineer` en paralelo. Proporciona el mismo alcance, los criterios y la lista de archivos modificados o nuevos.
4. Delega las correcciones bloqueantes a `developer` y repite las validaciones afectadas. Limita el flujo a dos ciclos automáticos de corrección y cierra los hilos terminados cuando dejen de ser necesarios.
5. Da por terminado el cambio cuando cumpla los criterios, ambos agentes den `PASS` y no queden hallazgos bloqueantes. Si una comprobación obligatoria no se puede ejecutar, reporta `BLOCKED` con la causa. Distingue las comprobaciones que no corresponden al alcance.

La respuesta final incluye los cambios, los hallazgos de revisión, las verificaciones ejecutadas y sus limitaciones.
