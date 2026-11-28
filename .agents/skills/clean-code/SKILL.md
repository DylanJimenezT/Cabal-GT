---
name: clean-code
description: Apply maintainability checks when implementing, refactoring, or reviewing Cabal GT TypeScript source in the apps or shared packages.
---

# Maintainable TypeScript for Cabal GT

Follow the architecture and verification rules selected in [AGENTS.md](../../../AGENTS.md). Apply this checklist to affected source files. Package configuration, generated code, SQL migrations and documentation are outside its scope.

- Keep related code together. Extract a function or component when doing so clarifies a responsibility, removes real duplication or makes behavior easier to test.
- Treat long functions, deep nesting and repeated branches as signals to inspect. Use any limits enforced by the repository's lint configuration. Consider readability and cohesion when suggesting a split.
- Use descriptive names, narrow types and explicit inputs. Validate external data at boundaries and avoid unsafe casts or suppressions that hide a type error.
- Preserve the web/API boundary. Hooks may encapsulate UI state and browser interactions. Keep shared HTTP schemas in `packages/contracts/` and catalog business rules inside the API.
- Keep the change focused. Reuse existing code where it preserves behavior and reserve unrelated cleanup for its own task.

When reviewing, explain the concrete impact of each finding and distinguish style suggestions from blocking issues under the repository's review criteria.
