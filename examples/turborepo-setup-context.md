# Turborepo Monorepo Setup - Scalable Multi-Package Architecture

## Overview

Turborepo provides high-performance build orchestration for JavaScript/TypeScript monorepos. It enables code sharing between applications while maintaining clear boundaries, fast builds through intelligent caching, and parallel task execution.

This pattern establishes a production-ready monorepo structure with shared packages, proper dependency management, and build optimization strategies.

**Value Provided:**
- Shared code between web app, mobile app, and backend services
- Dramatically faster builds through remote caching
- Type-safe internal packages with proper exports
- Clear separation between applications and shared libraries

## Key Decisions

1. **pnpm Workspaces**: Fastest package manager with efficient disk usage
2. **Just-in-Time (JIT) Packages**: Internal packages transpiled by consuming app
3. **Explicit Exports**: Every package defines clear public API via exports field
4. **Strict Dependencies**: No relative imports across package boundaries
5. **Centralized Config**: Shared TypeScript, ESLint, and Tailwind configurations

## Complete Implementation

### Directory Structure

```
my-turborepo/
├── apps/
│   ├── web/                    # Next.js web application
│   │   ├── src/
│   │   ├── package.json
│   │   └── next.config.js
│   ├── api/                    # Express/Fastify API server
│   │   ├── src/
│   │   └── package.json
│   └── mobile/                 # React Native app
│       ├── src/
│       └── package.json
├── packages/
│   ├── ui/                     # Shared React components
│   │   ├── src/
│   │   └── package.json
│   ├── database/               # Prisma client & schemas
│   │   ├── src/
│   │   └── package.json
│   ├── config-typescript/      # Shared tsconfig bases
│   │   └── package.json
│   ├── config-eslint/          # Shared ESLint configs
│   │   └── package.json
│   └── config-tailwind/        # Shared Tailwind preset
│       └── package.json
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
└── .npmrc
```

### 1. Root Configuration Files

#### pnpm-workspace.yaml
```yaml
# pnpm-workspace.yaml
packages:
  - "apps/*"
  - "packages/*"
```

#### Root package.json
```json
{
  "name": "my-turborepo",
  "private": true,
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev",
    "lint": "turbo run lint",
    "test": "turbo run test",
    "typecheck": "turbo run typecheck",
    "clean": "turbo run clean && rm -rf node_modules",
    "format": "prettier --write \"**/*.{ts,tsx,md}\""
  },
  "devDependencies": {
    "@repo/config-typescript": "workspace:*",
    "prettier": "^3.2.0",
    "turbo": "^2.0.0"
  },
  "packageManager": "pnpm@9.0.0",
  "engines": {
    "node": ">=20.0.0"
  }
}
```

#### .npmrc
```ini
# .npmrc
auto-install-peers=true
strict-peer-dependencies=false
```

### 2. Turbo Configuration (turbo.json)

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": [
    ".env",
    ".env.local"
  ],
  "globalEnv": [
    "NODE_ENV",
    "VERCEL_URL"
  ],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": [
        "$TURBO_DEFAULT$",
        ".env",
        ".env.production"
      ],
      "outputs": [
        ".next/**",
        "!.next/cache/**",
        "dist/**"
      ]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$"]
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$"]
    },
    "test": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$"],
      "outputs": ["coverage/**"]
    },
    "clean": {
      "cache": false
    },
    "db:generate": {
      "cache": false
    },
    "db:push": {
      "cache": false
    }
  }
}
```

### 3. Shared UI Package (Just-in-Time)

#### packages/ui/package.json
```json
{
  "name": "@repo/ui",
  "version": "0.0.0",
  "private": true,
  "sideEffects": false,
  "exports": {
    "./button": {
      "types": "./src/components/button.tsx",
      "default": "./src/components/button.tsx"
    },
    "./card": {
      "types": "./src/components/card.tsx",
      "default": "./src/components/card.tsx"
    },
    "./input": {
      "types": "./src/components/input.tsx",
      "default": "./src/components/input.tsx"
    },
    "./styles.css": "./src/styles.css"
  },
  "scripts": {
    "lint": "eslint . --max-warnings 0",
    "typecheck": "tsc --noEmit"
  },
  "peerDependencies": {
    "react": "^18.0.0",
    "react-dom": "^18.0.0"
  },
  "devDependencies": {
    "@repo/config-eslint": "workspace:*",
    "@repo/config-typescript": "workspace:*",
    "@types/react": "^18.2.0",
    "react": "^18.2.0",
    "typescript": "^5.3.0"
  }
}
```

#### packages/ui/src/components/button.tsx
```typescript
// packages/ui/src/components/button.tsx
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../utils/cn"

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"
```

### 4. Database Package (Compiled)

#### packages/database/package.json
```json
{
  "name": "@repo/database",
  "version": "0.0.0",
  "private": true,
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    },
    "./client": {
      "types": "./dist/client.d.ts",
      "default": "./dist/client.js"
    }
  },
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "clean": "rm -rf dist",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:studio": "prisma studio"
  },
  "dependencies": {
    "@prisma/client": "^5.10.0"
  },
  "devDependencies": {
    "@repo/config-typescript": "workspace:*",
    "prisma": "^5.10.0",
    "tsup": "^8.0.0",
    "typescript": "^5.3.0"
  }
}
```

#### packages/database/tsup.config.ts
```typescript
// packages/database/tsup.config.ts
import { defineConfig } from "tsup"

export default defineConfig({
  entry: ["src/index.ts", "src/client.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ["@prisma/client"],
})
```

### 5. TypeScript Configuration Package

#### packages/config-typescript/package.json
```json
{
  "name": "@repo/config-typescript",
  "version": "0.0.0",
  "private": true,
  "files": ["base.json", "nextjs.json", "react-library.json", "node.json"]
}
```

#### packages/config-typescript/base.json
```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "display": "Base",
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "strict": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true
  },
  "exclude": ["node_modules", "dist", ".turbo"]
}
```

#### packages/config-typescript/nextjs.json
```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "display": "Next.js",
  "extends": "./base.json",
  "compilerOptions": {
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "noEmit": true,
    "plugins": [{ "name": "next" }]
  }
}
```

### 6. Web App Configuration

#### apps/web/package.json
```json
{
  "name": "@repo/web",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@repo/database": "workspace:*",
    "@repo/ui": "workspace:*",
    "next": "^14.2.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@repo/config-eslint": "workspace:*",
    "@repo/config-typescript": "workspace:*",
    "@types/react": "^18.2.0",
    "typescript": "^5.3.0"
  }
}
```

#### apps/web/next.config.js
```javascript
// apps/web/next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@repo/ui"],
  experimental: {
    optimizePackageImports: ["@repo/ui"],
  },
}

module.exports = nextConfig
```

#### apps/web/tsconfig.json
```json
{
  "extends": "@repo/config-typescript/nextjs.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

## Common Gotchas

### 1. "Module not found" for workspace packages
**Problem:** Package not linked correctly
**Solution:** Run `pnpm install` from root. Check `workspace:*` syntax in dependencies.

### 2. Importing with `../` across packages
**Problem:** Direct relative imports bypass package boundaries
**Solution:** NEVER use `../` to import across packages. Always use `@repo/package-name`.

### 3. Barrel file performance issues
**Problem:** Re-exporting everything from index.ts causes slow builds
**Solution:** Use explicit exports in package.json. Import specific files: `@repo/ui/button`.

### 4. "Cannot find module" in IDE
**Problem:** TypeScript paths not resolving
**Solution:** Restart TS server. Ensure `transpilePackages` in next.config.js.

### 5. Build order issues
**Problem:** Package builds before its dependencies
**Solution:** Add `"dependsOn": ["^build"]` to turbo.json task.

### 6. Environment variables not available
**Problem:** Env vars missing in certain packages
**Solution:** Add to `globalEnv` in turbo.json or use `.env` in the specific app.

## Usage Examples

### Adding a New Shared Package

```bash
# 1. Create package directory
mkdir -p packages/utils/src

# 2. Initialize package.json
cd packages/utils
pnpm init

# 3. Configure package.json with proper exports
# 4. Add to consuming app's dependencies
cd ../../apps/web
pnpm add @repo/utils@workspace:*
```

### Running Tasks

```bash
# Build everything
pnpm build

# Build specific app
pnpm build --filter=@repo/web

# Dev mode for web and its dependencies
pnpm dev --filter=@repo/web...

# Run tests only in packages that changed
pnpm test --filter='[HEAD^1]'
```

### Using Remote Cache (Vercel)

```bash
# Link to Vercel
npx turbo link

# Set environment variables
TURBO_TEAM=your-team
TURBO_TOKEN=your-token

# Builds now use remote cache
pnpm build
```

## Related Patterns

- **nextauth-setup-context.md** - Authentication in monorepo apps
- **prisma-schema-context.md** - Database package setup
- **tailwind-design-context.md** - Shared Tailwind configuration

---
**Tags:** turborepo, monorepo, pnpm, workspaces, build-system
**Language:** TypeScript
**Framework:** Turborepo 2.x, pnpm 9.x
**Created:** 2025-12-28
**Estimated Time Saved:** 12 hours per project setup
