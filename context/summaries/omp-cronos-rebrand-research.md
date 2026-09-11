# omp→cronos Rebrand Research Summary

## Core Problem
The npm package scope was renamed from `@oh-my-pi` → `@cronos` and the bundled registry/keys/barrel files reference `cronos-*` file paths, but **4 source files were never renamed** from their original `omp-*` filenames. This creates broken imports.

## Files to Rename (4 src + 2 test + 1 py)
1. `src/discovery/omp-extension-roots.ts` → `cronos-extension-roots.ts`
2. `src/discovery/omp-plugins.ts` → `cronos-plugins.ts`
3. `src/internal-urls/omp-protocol.ts` → `cronos-protocol.ts`
4. `src/task/omp-command.ts` → `cronos-command.ts`
5. `test/discovery/omp-plugins.test.ts` → `cronos-plugins.test.ts`
6. `test/internal-urls/omp-protocol.test.ts` → `cronos-protocol.test.ts`
7. `packages/terminal-bench/agent/omp_local.py` → `cronos_local.py`

## Symbols to Rename
- `OmpExtensionRoot` → `CronosExtensionRoot` (interface)
- `injectOmpExtensionCliRoots` → `injectCronosExtensionCliRoots`
- `clearOmpExtensionCliRoots` → `clearCronosExtensionCliRoots`
- `getInjectedOmpExtensionCliRoots` → `getInjectedCronosExtensionCliRoots`
- `listOmpExtensionRoots` → `listCronosExtensionRoots`
- `OmpProtocolHandler` → `CronosProtocolHandler` (class)
- `OmpCommand` → `CronosCommand` (interface)
- `resolveOmpCommand` → `resolveCronosCommand`
- `OmpLocal` → `CronosLocal` (Python class)
- `PI_SUBPROCESS_CMD` → `CRONOS_SUBPROCESS_CMD` env var

## Broken Import Sites (already reference cronos-* paths but files don't exist)
- `legacy-pi-bundled-registry.ts` lines 373, 374, 488, 770 (auto-generated)
- `legacy-pi-bundled-keys.ts` lines 403, 404, 484
- `internal-urls/index.ts` line 19: `export * from "./cronos-protocol"`
- `discovery/index.ts` line 36: `import "./cronos-plugins"`
- `router.ts` line 15: `import { OmpProtocolHandler } from "./cronos-protocol"`
- `omp-plugins.test.ts` lines 32-34: imports from `cronos-extension-roots`
- `omp-protocol.test.ts` line 2: imports `InternalUrlRouter` via barrel

## python/robocronos/AGENTS.md Old References
- `oh-my-pi`: 6 | `roboomp`: 5 | `robomp`: 21 | `ROBOMP_*`: 10 | `PI_*`: 5 | `omp`: 13
- `cronos`/`robocronos`: 0 occurrences
