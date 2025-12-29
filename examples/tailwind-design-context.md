# Tailwind CSS v4 Design System - CSS-Native Theme Configuration

## Overview

Tailwind CSS v4 introduces a revolutionary CSS-native configuration using the `@theme` directive, replacing the JavaScript-based `tailwind.config.js`. This enables faster builds, better IDE support, and a more intuitive design system setup.

This pattern establishes a complete design system with semantic colors, custom spacing, typography, and reusable component patterns using Tailwind v4's new architecture.

**Value Provided:**
- Modern oklch color space for perceptually uniform colors
- Semantic design tokens that adapt to light/dark modes
- Consistent spacing and typography across the application
- Reusable component patterns via `@layer components`

## Key Decisions

1. **CSS-Native Configuration**: Use `@theme` instead of tailwind.config.js
2. **oklch Color Space**: Perceptually uniform colors with better dark mode support
3. **Semantic Tokens**: Named colors like `--color-background` instead of raw values
4. **Component Layer**: Define reusable patterns in `@layer components`
5. **Dark Mode Strategy**: Use CSS custom properties with `prefers-color-scheme`

## Complete Implementation

### 1. Main CSS Configuration

```css
/* src/styles/globals.css */
@import "tailwindcss";

/*
 * Tailwind v4 CSS-Native Theme Configuration
 *
 * The @theme directive replaces tailwind.config.js
 * All values become CSS custom properties automatically
 */
@theme {
  /* ========================================
   * COLOR PALETTE - Using oklch for perceptual uniformity
   * ======================================== */

  /* Primary Brand Colors */
  --color-primary-50: oklch(0.97 0.02 250);
  --color-primary-100: oklch(0.93 0.04 250);
  --color-primary-200: oklch(0.86 0.08 250);
  --color-primary-300: oklch(0.76 0.12 250);
  --color-primary-400: oklch(0.64 0.16 250);
  --color-primary-500: oklch(0.53 0.19 250);
  --color-primary-600: oklch(0.45 0.18 250);
  --color-primary-700: oklch(0.39 0.15 250);
  --color-primary-800: oklch(0.33 0.12 250);
  --color-primary-900: oklch(0.28 0.09 250);
  --color-primary-950: oklch(0.20 0.06 250);

  /* Neutral Gray Scale */
  --color-gray-50: oklch(0.98 0.00 0);
  --color-gray-100: oklch(0.96 0.00 0);
  --color-gray-200: oklch(0.92 0.00 0);
  --color-gray-300: oklch(0.87 0.00 0);
  --color-gray-400: oklch(0.70 0.00 0);
  --color-gray-500: oklch(0.55 0.00 0);
  --color-gray-600: oklch(0.45 0.00 0);
  --color-gray-700: oklch(0.37 0.00 0);
  --color-gray-800: oklch(0.27 0.00 0);
  --color-gray-900: oklch(0.20 0.00 0);
  --color-gray-950: oklch(0.13 0.00 0);

  /* Semantic Status Colors */
  --color-success-500: oklch(0.62 0.17 145);
  --color-warning-500: oklch(0.75 0.18 85);
  --color-error-500: oklch(0.58 0.22 25);
  --color-info-500: oklch(0.62 0.15 230);

  /* ========================================
   * SEMANTIC DESIGN TOKENS - Light Mode Default
   * ======================================== */

  /* Background Colors */
  --color-background: var(--color-gray-50);
  --color-background-subtle: var(--color-gray-100);
  --color-background-muted: var(--color-gray-200);
  --color-background-emphasis: var(--color-gray-300);

  /* Foreground/Text Colors */
  --color-foreground: var(--color-gray-900);
  --color-foreground-subtle: var(--color-gray-700);
  --color-foreground-muted: var(--color-gray-500);
  --color-foreground-emphasis: var(--color-gray-950);

  /* Surface Colors (Cards, Modals) */
  --color-surface: oklch(1.00 0.00 0);
  --color-surface-raised: oklch(0.99 0.00 0);
  --color-surface-overlay: oklch(0.97 0.00 0);

  /* Border Colors */
  --color-border: var(--color-gray-200);
  --color-border-subtle: var(--color-gray-100);
  --color-border-emphasis: var(--color-gray-300);

  /* Interactive States */
  --color-accent: var(--color-primary-500);
  --color-accent-foreground: oklch(1.00 0.00 0);
  --color-ring: var(--color-primary-400);

  /* ========================================
   * SPACING SCALE - 4px base unit
   * ======================================== */

  --spacing-0: 0px;
  --spacing-px: 1px;
  --spacing-0_5: 0.125rem;  /* 2px */
  --spacing-1: 0.25rem;     /* 4px */
  --spacing-1_5: 0.375rem;  /* 6px */
  --spacing-2: 0.5rem;      /* 8px */
  --spacing-2_5: 0.625rem;  /* 10px */
  --spacing-3: 0.75rem;     /* 12px */
  --spacing-3_5: 0.875rem;  /* 14px */
  --spacing-4: 1rem;        /* 16px */
  --spacing-5: 1.25rem;     /* 20px */
  --spacing-6: 1.5rem;      /* 24px */
  --spacing-7: 1.75rem;     /* 28px */
  --spacing-8: 2rem;        /* 32px */
  --spacing-9: 2.25rem;     /* 36px */
  --spacing-10: 2.5rem;     /* 40px */
  --spacing-12: 3rem;       /* 48px */
  --spacing-14: 3.5rem;     /* 56px */
  --spacing-16: 4rem;       /* 64px */
  --spacing-20: 5rem;       /* 80px */
  --spacing-24: 6rem;       /* 96px */
  --spacing-32: 8rem;       /* 128px */

  /* ========================================
   * TYPOGRAPHY
   * ======================================== */

  /* Font Families */
  --font-sans: "Inter Variable", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --font-display: "Cal Sans", var(--font-sans);

  /* Font Sizes */
  --text-xs: 0.75rem;       /* 12px */
  --text-sm: 0.875rem;      /* 14px */
  --text-base: 1rem;        /* 16px */
  --text-lg: 1.125rem;      /* 18px */
  --text-xl: 1.25rem;       /* 20px */
  --text-2xl: 1.5rem;       /* 24px */
  --text-3xl: 1.875rem;     /* 30px */
  --text-4xl: 2.25rem;      /* 36px */
  --text-5xl: 3rem;         /* 48px */
  --text-6xl: 3.75rem;      /* 60px */

  /* Line Heights */
  --leading-none: 1;
  --leading-tight: 1.25;
  --leading-snug: 1.375;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
  --leading-loose: 2;

  /* Letter Spacing */
  --tracking-tighter: -0.05em;
  --tracking-tight: -0.025em;
  --tracking-normal: 0em;
  --tracking-wide: 0.025em;
  --tracking-wider: 0.05em;

  /* ========================================
   * BORDER RADIUS
   * ======================================== */

  --radius-none: 0px;
  --radius-sm: 0.25rem;     /* 4px */
  --radius-DEFAULT: 0.375rem; /* 6px */
  --radius-md: 0.5rem;      /* 8px */
  --radius-lg: 0.75rem;     /* 12px */
  --radius-xl: 1rem;        /* 16px */
  --radius-2xl: 1.5rem;     /* 24px */
  --radius-full: 9999px;

  /* ========================================
   * SHADOWS
   * ======================================== */

  --shadow-sm: 0 1px 2px 0 oklch(0 0 0 / 0.05);
  --shadow-DEFAULT: 0 1px 3px 0 oklch(0 0 0 / 0.1), 0 1px 2px -1px oklch(0 0 0 / 0.1);
  --shadow-md: 0 4px 6px -1px oklch(0 0 0 / 0.1), 0 2px 4px -2px oklch(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px oklch(0 0 0 / 0.1), 0 4px 6px -4px oklch(0 0 0 / 0.1);
  --shadow-xl: 0 20px 25px -5px oklch(0 0 0 / 0.1), 0 8px 10px -6px oklch(0 0 0 / 0.1);

  /* ========================================
   * ANIMATIONS
   * ======================================== */

  --ease-DEFAULT: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);

  --duration-75: 75ms;
  --duration-100: 100ms;
  --duration-150: 150ms;
  --duration-200: 200ms;
  --duration-300: 300ms;
  --duration-500: 500ms;
}

/* ========================================
 * DARK MODE - Override semantic tokens
 * ======================================== */

@media (prefers-color-scheme: dark) {
  :root {
    /* Background Colors */
    --color-background: var(--color-gray-950);
    --color-background-subtle: var(--color-gray-900);
    --color-background-muted: var(--color-gray-800);
    --color-background-emphasis: var(--color-gray-700);

    /* Foreground/Text Colors */
    --color-foreground: var(--color-gray-50);
    --color-foreground-subtle: var(--color-gray-300);
    --color-foreground-muted: var(--color-gray-500);
    --color-foreground-emphasis: oklch(1.00 0.00 0);

    /* Surface Colors */
    --color-surface: var(--color-gray-900);
    --color-surface-raised: var(--color-gray-850);
    --color-surface-overlay: var(--color-gray-800);

    /* Border Colors */
    --color-border: var(--color-gray-800);
    --color-border-subtle: var(--color-gray-850);
    --color-border-emphasis: var(--color-gray-700);

    /* Adjusted accent for dark mode contrast */
    --color-accent: var(--color-primary-400);
    --color-ring: var(--color-primary-500);
  }
}

/* Manual dark mode class support */
.dark {
  --color-background: var(--color-gray-950);
  --color-background-subtle: var(--color-gray-900);
  --color-foreground: var(--color-gray-50);
  --color-foreground-subtle: var(--color-gray-300);
  --color-surface: var(--color-gray-900);
  --color-border: var(--color-gray-800);
  --color-accent: var(--color-primary-400);
}

/* ========================================
 * BASE LAYER - Default element styles
 * ======================================== */

@layer base {
  *,
  *::before,
  *::after {
    border-color: var(--color-border);
  }

  html {
    color: var(--color-foreground);
    background-color: var(--color-background);
    font-family: var(--font-sans);
  }

  body {
    min-height: 100vh;
    line-height: var(--leading-normal);
  }

  h1, h2, h3, h4, h5, h6 {
    font-family: var(--font-display);
    font-weight: 600;
    letter-spacing: var(--tracking-tight);
    color: var(--color-foreground-emphasis);
  }

  h1 { font-size: var(--text-4xl); line-height: var(--leading-tight); }
  h2 { font-size: var(--text-3xl); line-height: var(--leading-tight); }
  h3 { font-size: var(--text-2xl); line-height: var(--leading-snug); }
  h4 { font-size: var(--text-xl); line-height: var(--leading-snug); }

  code, pre {
    font-family: var(--font-mono);
  }
}

/* ========================================
 * COMPONENT LAYER - Reusable patterns
 * ======================================== */

@layer components {
  /* Button Component */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-2);
    padding: var(--spacing-2) var(--spacing-4);
    font-size: var(--text-sm);
    font-weight: 500;
    line-height: var(--leading-normal);
    border-radius: var(--radius-md);
    transition-property: color, background-color, border-color, box-shadow;
    transition-duration: var(--duration-150);
    transition-timing-function: var(--ease-DEFAULT);
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid var(--color-ring);
      outline-offset: 2px;
    }

    &:disabled {
      opacity: 0.5;
      pointer-events: none;
    }
  }

  .btn-primary {
    background-color: var(--color-accent);
    color: var(--color-accent-foreground);

    &:hover {
      background-color: var(--color-primary-600);
    }
  }

  .btn-secondary {
    background-color: var(--color-background-muted);
    color: var(--color-foreground);

    &:hover {
      background-color: var(--color-background-emphasis);
    }
  }

  .btn-outline {
    border: 1px solid var(--color-border);
    background-color: transparent;
    color: var(--color-foreground);

    &:hover {
      background-color: var(--color-background-subtle);
    }
  }

  .btn-ghost {
    background-color: transparent;
    color: var(--color-foreground);

    &:hover {
      background-color: var(--color-background-subtle);
    }
  }

  /* Card Component */
  .card {
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
  }

  .card-header {
    padding: var(--spacing-6);
    border-bottom: 1px solid var(--color-border-subtle);
  }

  .card-content {
    padding: var(--spacing-6);
  }

  .card-footer {
    padding: var(--spacing-6);
    border-top: 1px solid var(--color-border-subtle);
  }

  /* Input Component */
  .input {
    display: block;
    width: 100%;
    padding: var(--spacing-2) var(--spacing-3);
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
    color: var(--color-foreground);
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    transition: border-color var(--duration-150) var(--ease-DEFAULT),
                box-shadow var(--duration-150) var(--ease-DEFAULT);

    &::placeholder {
      color: var(--color-foreground-muted);
    }

    &:focus {
      outline: none;
      border-color: var(--color-accent);
      box-shadow: 0 0 0 3px oklch(from var(--color-accent) l c h / 0.15);
    }

    &:disabled {
      opacity: 0.5;
      background-color: var(--color-background-muted);
    }
  }

  /* Badge Component */
  .badge {
    display: inline-flex;
    align-items: center;
    padding: var(--spacing-0_5) var(--spacing-2);
    font-size: var(--text-xs);
    font-weight: 500;
    border-radius: var(--radius-full);
    background-color: var(--color-background-muted);
    color: var(--color-foreground-subtle);
  }

  .badge-primary {
    background-color: oklch(from var(--color-accent) l c h / 0.15);
    color: var(--color-accent);
  }

  .badge-success {
    background-color: oklch(from var(--color-success-500) l c h / 0.15);
    color: var(--color-success-500);
  }

  .badge-error {
    background-color: oklch(from var(--color-error-500) l c h / 0.15);
    color: var(--color-error-500);
  }
}

/* ========================================
 * UTILITY LAYER - Custom utilities
 * ======================================== */

@layer utilities {
  .text-balance {
    text-wrap: balance;
  }

  .text-gradient {
    background: linear-gradient(
      135deg,
      var(--color-primary-400),
      var(--color-primary-600)
    );
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .animate-fade-in {
    animation: fade-in var(--duration-300) var(--ease-out);
  }

  .animate-slide-up {
    animation: slide-up var(--duration-300) var(--ease-out);
  }

  @keyframes fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes slide-up {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
}
```

## Common Gotchas

### 1. Variables not applying in Tailwind classes
**Problem:** `bg-background` doesn't work
**Solution:** Use exact token names: `bg-[--color-background]` or define in `@theme`.

### 2. Dark mode not switching
**Problem:** Colors don't update with system preference
**Solution:** Semantic tokens must use CSS custom properties, not static oklch values.

### 3. oklch not supported in older browsers
**Problem:** Colors break in Safari < 15.4
**Solution:** Add fallbacks: `background: #fff; background: oklch(1 0 0);`

### 4. Component styles not applying
**Problem:** `.btn` class has no effect
**Solution:** Ensure `@layer components` is after `@import "tailwindcss"`.

### 5. Custom fonts not loading
**Problem:** Font family reverts to system fonts
**Solution:** Import fonts before `@theme` and ensure variable font files are loaded.

## Usage Examples

### Using Semantic Colors
```html
<div class="bg-background text-foreground">
  <p class="text-foreground-muted">Subtle text</p>
  <button class="bg-accent text-accent-foreground">
    Primary Action
  </button>
</div>
```

### Component Usage
```html
<div class="card">
  <div class="card-header">
    <h3>Card Title</h3>
  </div>
  <div class="card-content">
    <input class="input" placeholder="Enter text..." />
  </div>
  <div class="card-footer">
    <button class="btn btn-primary">Submit</button>
    <button class="btn btn-ghost">Cancel</button>
  </div>
</div>
```

### Combining with Tailwind Utilities
```html
<button class="btn btn-primary px-8 py-3 text-lg shadow-lg">
  Large Primary Button
</button>
```

## Related Patterns

- **turborepo-setup-context.md** - Sharing Tailwind config across packages
- **component-library-context.md** - Building a design system library
- **nextjs-app-router-context.md** - CSS loading in Next.js App Router

---
**Tags:** tailwind, css, design-system, oklch, dark-mode, theming
**Language:** CSS
**Framework:** Tailwind CSS v4
**Created:** 2025-12-28
**Estimated Time Saved:** 6 hours per design system setup
