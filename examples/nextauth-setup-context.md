# Next-Auth v5 with Prisma - Edge-Compatible Authentication Setup

## Overview

Next-Auth v5 (Auth.js) introduces edge runtime support, but Prisma ORM cannot run on the Edge runtime due to its binary dependencies. This creates a conflict when using Prisma as your database adapter while wanting middleware-based authentication checks.

This pattern solves the edge compatibility problem by splitting your auth configuration into two files: an edge-safe config for middleware and a full config with the Prisma adapter for server-side operations.

**Value Provided:**
- Authentication that works in both Edge and Node.js runtimes
- Type-safe session handling throughout your application
- Secure middleware-based route protection
- Support for multiple auth providers (OAuth + Credentials)

## Key Decisions

1. **Split Configuration Pattern**: Separate edge-safe config from adapter config
2. **JWT Strategy**: Use JWT for session to enable edge middleware checks
3. **Prisma Adapter**: Full database session management for server operations
4. **Middleware Protection**: Route-level auth checks without database calls
5. **Callbacks Separation**: Auth callbacks in base config, adapter-dependent logic in full config

## Complete Implementation

### Directory Structure

```
src/
├── auth.config.ts      # Edge-safe configuration (no Prisma)
├── auth.ts             # Full configuration with Prisma adapter
├── middleware.ts       # Edge middleware for route protection
└── app/
    └── api/
        └── auth/
            └── [...nextauth]/
                └── route.ts   # Auth API route handler
```

### 1. Edge-Safe Configuration (auth.config.ts)

```typescript
// src/auth.config.ts
import type { NextAuthConfig } from "next-auth"
import GitHub from "next-auth/providers/github"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import { z } from "zod"

// Validation schema for credentials
const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

/**
 * Edge-safe auth configuration
 *
 * IMPORTANT: This file must NOT import Prisma or any Node.js-only modules.
 * It runs in Edge middleware where only Web APIs are available.
 */
export const authConfig: NextAuthConfig = {
  // Use JWT strategy for edge compatibility
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  pages: {
    signIn: "/auth/login",
    signUp: "/auth/register",
    error: "/auth/error",
    verifyRequest: "/auth/verify",
  },

  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      // Note: Actual credential verification happens in auth.ts
      // This authorize function is overridden in the full config
      async authorize(credentials) {
        const validated = credentialsSchema.safeParse(credentials)
        if (!validated.success) return null
        // Placeholder - real logic in auth.ts with Prisma
        return null
      },
    }),
  ],

  callbacks: {
    // Runs on every request - must be edge-compatible
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isOnDashboard = nextUrl.pathname.startsWith("/dashboard")
      const isOnAdmin = nextUrl.pathname.startsWith("/admin")
      const isOnAuth = nextUrl.pathname.startsWith("/auth")

      // Protect dashboard routes
      if (isOnDashboard || isOnAdmin) {
        if (!isLoggedIn) return false
        // Admin routes require admin role
        if (isOnAdmin && auth?.user?.role !== "ADMIN") {
          return Response.redirect(new URL("/dashboard", nextUrl))
        }
        return true
      }

      // Redirect logged-in users away from auth pages
      if (isOnAuth && isLoggedIn) {
        return Response.redirect(new URL("/dashboard", nextUrl))
      }

      return true
    },

    // JWT callback - add custom claims
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.organizationId = user.organizationId
      }

      // Handle session updates
      if (trigger === "update" && session) {
        token.name = session.name
        token.organizationId = session.organizationId
      }

      return token
    },

    // Session callback - expose claims to client
    session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.organizationId = token.organizationId as string
      }
      return session
    },
  },
}
```

### 2. Full Configuration with Prisma (auth.ts)

```typescript
// src/auth.ts
import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import { authConfig } from "./auth.config"
import bcrypt from "bcryptjs"

/**
 * Full auth configuration with Prisma adapter
 *
 * This file runs in Node.js runtime only (API routes, server components).
 * It extends the edge-safe config with database operations.
 */
export const {
  handlers: { GET, POST },
  auth,
  signIn,
  signOut,
} = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),

  // Override credentials provider with actual Prisma lookup
  providers: authConfig.providers.map((provider) => {
    if (provider.id === "credentials") {
      return {
        ...provider,
        async authorize(credentials) {
          const { email, password } = credentials as {
            email: string
            password: string
          }

          const user = await prisma.user.findUnique({
            where: { email },
            select: {
              id: true,
              email: true,
              name: true,
              password: true,
              role: true,
              organizationId: true,
              emailVerified: true,
            },
          })

          if (!user || !user.password) return null

          const passwordMatch = await bcrypt.compare(password, user.password)
          if (!passwordMatch) return null

          // Check email verification if required
          if (!user.emailVerified) {
            throw new Error("Email not verified")
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            organizationId: user.organizationId,
          }
        },
      }
    }
    return provider
  }),

  events: {
    // Log sign-in events
    async signIn({ user, account }) {
      await prisma.auditLog.create({
        data: {
          action: "SIGN_IN",
          userId: user.id!,
          metadata: {
            provider: account?.provider,
            timestamp: new Date().toISOString(),
          },
        },
      })
    },

    // Handle account linking
    async linkAccount({ user, account }) {
      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      })
    },
  },
})

// Type augmentation for custom session properties
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: string
      organizationId: string
    } & DefaultSession["user"]
  }

  interface User {
    role: string
    organizationId: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: string
    organizationId: string
  }
}
```

### 3. Middleware Setup (middleware.ts)

```typescript
// src/middleware.ts
import NextAuth from "next-auth"
import { authConfig } from "./auth.config"

// Use ONLY the edge-safe config here
const { auth } = NextAuth(authConfig)

export default auth

export const config = {
  // Matcher ignores static files and API routes (except auth)
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|public).*)",
  ],
}
```

### 4. API Route Handler

```typescript
// src/app/api/auth/[...nextauth]/route.ts
import { GET, POST } from "@/auth"

export { GET, POST }
```

### 5. Using Auth in Server Components

```typescript
// src/app/dashboard/page.tsx
import { auth } from "@/auth"
import { redirect } from "next/navigation"

export default async function DashboardPage() {
  const session = await auth()

  if (!session) {
    redirect("/auth/login")
  }

  return (
    <div>
      <h1>Welcome, {session.user.name}</h1>
      <p>Role: {session.user.role}</p>
      <p>Organization: {session.user.organizationId}</p>
    </div>
  )
}
```

### 6. Client-Side Session Access

```typescript
// src/components/user-menu.tsx
"use client"

import { useSession, signOut } from "next-auth/react"

export function UserMenu() {
  const { data: session, status } = useSession()

  if (status === "loading") return <Skeleton />
  if (!session) return <LoginButton />

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        {session.user.name}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => signOut()}>
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

## Common Gotchas

### 1. "PrismaClient cannot be run in Edge runtime"
**Problem:** Importing Prisma in middleware.ts or auth.config.ts
**Solution:** Keep all Prisma imports in auth.ts only. Middleware must use authConfig.

### 2. "Credentials provider returns null"
**Problem:** The authorize function in auth.config.ts is a placeholder
**Solution:** The real authorize logic is in auth.ts which overrides the provider.

### 3. "Session doesn't have custom properties"
**Problem:** TypeScript doesn't recognize custom session fields
**Solution:** Add type declarations in auth.ts as shown above.

### 4. "Middleware runs on every request"
**Problem:** Performance impact from constant auth checks
**Solution:** Use specific matcher patterns to exclude static files.

### 5. "signIn/signOut not working in Server Components"
**Problem:** These are client-side functions
**Solution:** Use form actions or redirect to auth pages from server components.

## Usage Examples

### Protecting API Routes
```typescript
// src/app/api/protected/route.ts
import { auth } from "@/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return NextResponse.json({ data: "Protected content" })
}
```

### Role-Based Access
```typescript
// src/lib/auth-utils.ts
import { auth } from "@/auth"

export async function requireAdmin() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Admin access required")
  }
  return session
}
```

## Related Patterns

- **prisma-schema-context.md** - Database schema for User, Account, Session models
- **middleware-patterns-context.md** - Advanced middleware composition
- **rbac-authorization-context.md** - Role-based access control patterns

---
**Tags:** authentication, next-auth, prisma, edge-runtime, jwt, oauth
**Language:** TypeScript
**Framework:** Next.js 14+, Auth.js v5
**Created:** 2025-12-28
**Estimated Time Saved:** 8 hours per implementation
