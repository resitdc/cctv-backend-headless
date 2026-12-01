# Backend Architecture Guidelines

## API Design Pattern
Always use this specific 3-layer + modular region-provider architecture when extending this backend:

1. **Modular Region Providers** (`src/services/regions/<region>/`)
   - Each region has its own isolated directory (e.g. `src/services/regions/bandung/`) containing constants, types, helpers, and `XxxRegion.service.ts` implementing `IRegionProvider`.
   - Register every new region provider once in `src/services/regions/registry.ts`.
   - All regions are automatically exposed through the exact same `/api/v1/cctv/:region/...` endpoints.

2. **Service Layer** (`src/services/cctv/Cctv.service.ts`)
   - Encapsulates region routing, filtering, nearest-camera distance sorting, and capture orchestration.
   - Exported as a singleton instance (`export default new CctvService();`).

3. **Validation** (`src/controllers/.../validation.ts`)
   - Uses `Joi` to define request schema validation (`params`, `query`, `body`).
   - Schemas are exported as named variables.

4. **Controller Layer** (`src/controllers/.../index.ts`)
   - Parses `req.params`, `req.query`, `req.body`.
   - Calls the `Service` layer.
   - Responds using `@utils/response` (`successResponse`, `successListResponse`) or raw media buffer when `output=binary`.
   - Always wrapped in `try...catch` calling `next(error)`.

5. **Routes** (`src/routes/v1/...`)
   - Imports controllers and validations.
   - Injects validation middleware (`validateParams`, `validateQuery`, `validateBody`) from `@middlewares/validationMiddlewareNew` BEFORE the controller.
