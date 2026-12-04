# Sistine

A glassmorphic component library built on filtered light: colour cast through tinted glass, surfaces cut and polished like sheet acrylic, and a spectrum of stone tints that retune the whole system from a single hue. Built with Next.js 16, React 19, and the shadcn-ui registry.

![Sistine](https://img.shields.io/badge/Sistine-v0.1.0-blue)
![Next.js](https://img.shields.io/badge/Next.js-16.0-black)
![React](https://img.shields.io/badge/React-19.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0-blue)

## ✨ Features

- **50+ Glass Components** - Comprehensive collection of beautiful, glassy UI components
- **Light Through Glass** - Layered translucency, cut edges, and depth that hold up on any backdrop
- **OKLCH tint system** - Recolor every glass surface from a hue + chroma pair or a built-in preset
- **Theme Support** - Built-in light/dark mode with automatic theme switching
- **Enhanced Effects** - Glow, shimmer, ripple, and gradient animations
- **Fully Customizable** - Per-component glass effect customization
- **Package Manager Support** - Install with bun, pnpm, yarn, or npm
- **TypeScript** - Fully typed components for better developer experience
- **Accessible** - Built on Radix UI primitives for accessibility
- **Tailwind CSS** - Utility-first styling with CSS variables

## 🚀 Quick Start

### Installation

Sistine is a namespaced shadcn registry. Add the `@sistine` namespace to your project's `components.json` **once**:

```json
{
  "registries": {
    "@sistine": "https://raw.githubusercontent.com/Weekendsuperhero-io/sistine/main/public/r/{name}.json"
  }
}
```

Then add any component with the shadcn CLI using your preferred package manager:

**bun:**
```bash
bunx shadcn@latest add @sistine/button
```

**pnpm:**
```bash
pnpm dlx shadcn@latest add @sistine/button
```

**yarn:**
```bash
yarn dlx shadcn@latest add @sistine/button
```

**npm:**
```bash
npx shadcn@latest add @sistine/button
```

### Usage

After installation, import and use components in your project:

```tsx
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function Example() {
  return (
    <div>
      <Button effect="glow">
        Click me
      </Button>
      <Card material="frosted" border gradient>
        <CardHeader>
          <CardTitle>Beautiful Card</CardTitle>
        </CardHeader>
        <CardContent>Your content here</CardContent>
      </Card>
    </div>
  )
}
```

> **Note:** The import path depends on your project's component directory configuration. By default, shadcn CLI installs components to `@/components/ui/`.

## 📚 Documentation

Visit the [full documentation](https://sistine.weekendsuperhero.io) for:
- Complete component reference
- Installation guides
- Customization examples
- Theme configuration
- Glass effect customization

## 🎨 Interactive Playground

Explore and test components interactively with Storybook:

```bash
# Start Storybook
bun run storybook

# Build Storybook (static)
bun run storybook:build
```

Storybook provides:
- ✨ Live component previews
- 🎛️ Interactive controls for all props
- 📖 Auto-generated documentation
- ♿ Accessibility testing
- 🌓 Theme switching
- 📱 Responsive viewport testing

Visit `http://localhost:6006` after starting Storybook.

## 🏗️ Architecture

Every component lives in a single tree (`components/ui/[name].tsx`, published under `registry/ui/`) and draws its surface from the **material system** in `lib/material.ts`:

- **Six materials** (`glass`, `frosted`, `crystal`, `lustre`, `chakra`, `lucite`) via the `material` prop. Leave it off and the surface is **adaptive**: it follows the page's `data-glass` style; an explicit material pins the element under any page style. **Lustre** adds a polished tinted body, diagonal reflections, and a soft halo.
- **Lucite** is the fully solid material, formerly called Opaque. Existing `material="opaque"`, `data-material="opaque"`, `data-glass="opaque"`, and saved style preferences remain supported. The `--glass-opaque-*` and `--foreground*-opaque` token names are retained for compatibility.
- **Full palette comparison** at `/comparison`: every named preset across all six materials, following the page’s day/night mode and selected background. The page shares its palette with the color picker.
- **Orthogonal axes** (`border`, `veil`, `diffuse`, `gradient`, `glow`, `sheen`, `flat`, `blur`) layered on top of any material. Booleans with typed refinements: `border="rim" | "frame"` (2px / 4px), `borderColor="ink"` (the border in the text colour rather than the material's near-white edge, which reads as nothing on light themes), `diffuse="stained"` (dyed glass), `glow="lg"`. `flat` drops the surface's drop shadow (it keeps the material's inset bevel, and Chakra's cut) and `blur={false}` its backdrop blur: the Badge has both, and `data-flat-shadow` on the page raises flat surfaces again.
- **Hover effects**: `effect="glow | shimmer | ripple | lift | scale"` from `lib/hover-effects.ts`.
- Accessibility from Radix UI primitives, fully typed, and themed through CSS tokens.

Components call `materialSurface()` from `lib/material.ts` instead of hardcoding recipe class strings, so the material → markup mapping lives in one place.

## 🌐 Browser support

**Safari 17.5+ · Chrome 120+ · Edge 120+ · Firefox 128+**: declared as `browserslist` in `package.json`.

This floor is derived from what the theme actually uses, not chosen. The binding constraints are:

| Feature | Needs | Used for |
|---|---|---|
| `text-wrap: balance` | Safari 17.5 | `CardTitle`, `CardDescription` |
| CSS nesting (bare `&`) | Chrome 120 | `app/theme/utilities.css` |
| `mask-composite` (unprefixed) | Chrome 120 | pattern scenes, glass masks |
| `@property` | Firefox 128 | Tailwind v4's own output |
| `oklch()` / `color-mix()` | Safari 16.2 · Chrome 111 | every colour in the theme |

Tailwind v4's own baseline (Safari 16.4 / Chrome 111 / Firefox 128) sits just under this, so the floor is set by Sistine's CSS rather than by Tailwind.

**Checked on every test run.** `bun run test:compat` (part of `bun run test`) reads every CSS feature the library ships against this `browserslist` in MDN's browser-compat-data, the data Can I use draws on, and fails on anything a target lacks. It reads the site's stylesheet as the build ships it (Tailwind's output, lowered by Lightning CSS for these targets, which is where Safari's `-webkit-` twins come from) and the CSS the pattern scenes write at runtime, and prints the features that set the floor in each browser. Features newer than the floor appear only behind `@supports` (the discs' and the chase lanes' `round()`, Chrome 125) or as enhancements that degrade to something correct, each listed in the script with its reason: `field-sizing` (a textarea grows with its content), `scrollbar-color` / `scrollbar-width`, and `text-wrap: pretty`. What it cannot check is whether a browser draws a supported feature correctly: that still takes looking at the scenes in each engine.

That `browserslist` belongs to this repository: it is what Sistine's own build targets and what the floor above was measured against. It does not travel with the registry items, so a consuming app is not covered by it. Declare your own `browserslist` at or above this floor; without one, your CSS toolchain falls back to its defaults, which may target engines the theme does not render in.

Below the floor there is **one safety net, not a polyfill**: `app/theme/tokens.css` ends with an `@supports not (color: oklch(…))` block that restores a legible background, foreground and panel fill. Because every colour is an oklch value passed through a custom property, an engine without oklch resolves those properties to invalid at substitution time and computes them to `unset`, so surfaces go transparent rather than falling back. The block prevents that; it does not reproduce the palette.

### In a Tauri app

Tauri renders with each platform's own web view, so the floor above becomes an operating-system floor:

| Platform | Web view | Minimum |
|---|---|---|
| macOS | WKWebView: the system WebKit, the installed Safari's | **macOS 15 Sequoia**, which ships Safari 18. Set `bundle.macOS.minimumSystemVersion` to `"15.0"` in `tauri.conf.json`. |
| Windows | WebView2 (Chromium, evergreen) | Windows 10 or 11 with the evergreen runtime, Tauri's default: it tracks current Edge. WebView2 on Windows 7 and 8 stopped at 109, below the floor; a fixed-version runtime must be 120 or later. |
| Linux | WebKitGTK | Not expressible in `browserslist`; its features track Safari's of the same period, so WebKitGTK from 2024 on. Verify on the distributions you ship to. The glass blur rides the GPU compositing path, which some Linux setups turn off to work around drivers, so check the blur there too. |

No platform uses Firefox as its web view: the Firefox floor above is for the open web. Keep the app's own `browserslist` at Safari 17.5 even though macOS 15 starts at Safari 18: at 18 the build stops writing the `-webkit-` twins (`-webkit-backdrop-filter`), and WebKitGTK, which lags Safari, may still need them. The compatibility check above covers support, not rendering, and the system web view IS the renderer: test on the oldest macOS you support as well as the newest, and on Linux.

## 🎨 Customization

### Retint all glass

Every color is authored in **oklch** in `app/theme/` (aggregated by `app/globals.css`; full reference: [`docs/color-tokens.md`](./docs/color-tokens.md)). The whole glass system is driven by the tint variables. Change them, or set a preset on `<html data-glass-tint="…">`, to recolor every surface, border, and accent at once:

```css
:root {
  --glass-tint-h: 250; /* hue 0–360 */
  --glass-tint-c: 0.018; /* chroma: the "how colorful" master (0 = neutral) */
}
```

Raise `--glass-tint-c` freely: the surfaces with lightness headroom (`--primary`, `--glass-tint-wash`, the opaque body) scale with it, while the near-white sheet and borders read a capped `--glass-tint-c-hi` instead. At L 95–100% sRGB holds almost no chroma, and how much survives depends on the hue, so uncapped they would drift per preset and per engine. `bun run test:gamut` scores every preset against the sRGB ceiling and fails if a new one reaches further out than those shipping today.

Built-in presets ship as `[data-glass-tint]` blocks: **jewels** (single hue: selenite, onyx, tourmaline, rose, goldstone, carnelian, topaz, amber, moonstone, citrine, peridot, aventurine, turquoise, aquamarine, celestite, sapphire, sodalite, lapis, tanzanite, amethyst, rhodolite) and **frescoes** (multi-hue: sistine, hero, aurora, gloaming; `muse` is still accepted as an alias of `hero`). **Onyx** stays near-black with light text in both light and dark mode. Switch the surface treatment with `data-glass` on `<html>`: `glass` (default), `frosted`, `crystal`, `lustre`, `chakra`, `lucite`. Components also take a `glow` axis prop, a tint-tracking colored halo documented in [`docs/glow.md`](./docs/glow.md).

**Presets are turnkey, pure CSS.** Set the attribute and toggle `.dark` (e.g. next-themes): every preset and fresco carries its own day + night values, the scene backgrounds flip with the mode, and static text baselines keep every material legible with no JavaScript. Optionally install and mount `<AutoForeground />` (once, in your root layout) to upgrade those baselines to exact APCA-solved foregrounds that re-band live as the tint, mode, or surface knobs change. It refines; it is never required.

**Night goes deep.** At night (`.dark`) the tint wash and the tonal gloss paint at the *darker of* their own lightness and `--glass-night-depth` (`100` by day, so nothing moves; `35` at night), so white text reads on every tint, and a preset already deeper keeps its own (Onyx). The night wash's chroma is capped at its own hue's sRGB ceiling at that depth (`--glass-wash-c-max`, a function of the hue every tint scope evaluates), so every preset and custom colour keeps its hue and never clips. The edges, the focus ring and the hover, secondary and muted fills are re-placed against the deep floor (the edges, ring, hover and secondary fills lift above it; the muted fill, which carries body text, recesses under it), with the text on each still at its floor. Raise `--glass-night-depth` on `.dark` to lighten night again.

**Day follows the hue.** By day the backing under sheer glass, the tonal crystal gloss and the tint wash take a share of *their own hue's* sRGB ceiling (92% at L92, 95% at L97, 95% at L72: `--glass-solidify-c-max`, `--glass-gloss-c-max`, `--glass-wash-c-max`, each a function of the hue every tint scope evaluates) instead of a flat cap sized for the tightest hue. On green, yellow and teal themes, the status tints and the frescoes the gloss carries 1.7–5× the colour and the backing up to 3.3×, a custom colour's wash no longer clips, and body text keeps its floor on every preset. Moonstone keeps its cream, and night is unchanged.

### The other mode on one element

`data-mode="inverse"` draws an element (and what is inside it) in the page's glass of the OTHER mode: on a day page the
page's night glass, on a night page its day glass, in the page's own theme and page style. It is for something that has to
stand apart from the page in the page's own material, a chosen option for one:

```html
<html data-glass-tint="sapphire" data-glass="lustre">
  <!-- day page: this tab is sapphire's night lustre, with night ink -->
  <button class="glass" data-mode="inverse" aria-selected="true">Overview</button>
</html>
```

Every knob the engine composes from, and the `dark:` variant, follow it; a tint scope inside it draws as the other mode
draws that scope, and the page's theme wins over any tint scope between the page and it. On a night page its day glass
draws each style's marks (the bevel, Chakra's facets, the crystal gloss, Lustre's polish, Frosted's glow) in a deep tone
of the theme, kept to the edge, since near-white marks vanish on a light body and dark words on it need the middle clear.
Onyx is dark in either mode, so on an Onyx page the inverse is Selenite by day. See
[`docs/color-tokens.md`](./docs/color-tokens.md#the-other-mode-on-one-element).

`data-mode="night"` draws an element in the page's theme at night, whatever the page's mode: on a day page the page's
night glass (what the inverse draws there), on a night page the night glass again, re-composed on the element so it is
the page's theme even inside a tint scope. It is for something that is the theme's night glass in both modes:

```html
<html data-glass-tint="sapphire" data-glass="lustre">
  <!-- day or night page: this option is sapphire's night lustre -->
  <button class="glass" data-mode="night" aria-pressed="true">Overview</button>
</html>
```

### Per-Component Customization

Pass CSS-variable overrides through the `glassVars` helper (the successor to the old `glass={{…}}` prop; it emits `--glass-*` / `--srf-*` custom properties that route through the token system):

```tsx
import { glassVars } from "@/lib/material"

<Card style={glassVars({ tintH: 293, blur: 30, opacity: 0.3 })}>
  Content
</Card>
```

## 📦 Available Components

### Form Components
- Button, Input, Textarea, Label
- Checkbox, Switch, Radio Group
- Select, Input OTP

### Display Components
- Card, Badge, Avatar, Alert
- Skeleton, Separator, Table

### Overlay Components
- Dialog, Alert Dialog, Popover
- Tooltip, Hover Card, Sheet
- Drawer, Sidebar

### Navigation Components
- Tabs, Accordion, Breadcrumb
- Dropdown Menu, Navigation Menu
- Pagination, Scroll Area

### Data Display
- Calendar, Chart, Command
- Slider, Toggle, Toggle Group

And more! See the [full component list](https://sistine.weekendsuperhero.io/components).

## 🛠️ Development

### Prerequisites

- **Node.js 26**, the active LTS: the version in `.node-version`, which CI reads too. The test tooling needs at least 22.22.2 or 24.15 (jsdom 31).
- **Bun 1.4.3**, the version in `.bun-version`, which CI reads too. It is required, not one choice among package managers: the scripts call it directly (`bun run typecheck` is `bun check`, new in 1.4.3; the compatibility check runs under Bun), and `bunfig.toml` pins the install layout the type check depends on.

### Setup

```bash
# Clone the repository
git clone https://github.com/Weekendsuperhero-io/sistine.git
cd sistine

# Install dependencies
bun install

# Start development server
bun run dev

# Run the tests and every check (theme, patterns, browser compatibility, gamut, contrast, DOM tests)
bun run test

# Type-check
bun run typecheck

# Start Storybook (interactive playground)
bun run storybook

# Build the project
bun run build

# Build the registry
bun run registry:build
```

### Project Structure

```
sistine/
├── app/                    # Next.js app directory
├── components/             # Shared components
├── lib/                    # Utilities and helpers
├── public/                 # Static assets
├── registry/
│   └── ui/                # Components (one tree, material system)
├── stories/               # Storybook stories
└── registry.json          # Component registry
```

## 🚀 Deployment

The site is a **fully static build** (`output: "export"`), so it deploys as plain files to any static host: Cloudflare Pages, Cloudflare Workers Static Assets, Vercel, Netlify, S3. There is no server at request time.

Storybook is folded into the same output at `/storybook`, so one deploy covers both.

| Setting | Value |
|---|---|
| Install command | `bun install --frozen-lockfile` |
| Build command | `bun run storybook:build && bun run build && bun run storybook:export` |
| Output directory | `out` |

**Order matters.** `storybook:build` produces `storybook-static/`, `build` exports the site to `out/`, and `storybook:export` copies Storybook into `out/storybook/`. Running the export before the build fails with an explicit message rather than silently shipping without Storybook.

### Environment variables

| Variable | Purpose | Default if unset |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Absolute URLs in `/rss.xml`. Baked at build time, so set it per environment or previews advertise production links. | `https://sistine.weekendsuperhero.io` |
| `NEXT_PUBLIC_STORYBOOK_URL` | Where component pages link for Storybook docs. | `https://sistine.weekendsuperhero.io/storybook` |

### Build Commands

```bash
# Full deployable build (site + Storybook at /storybook)
bun run storybook:build && bun run build && bun run storybook:export

# Site only
bun run build

# Storybook only
bun run storybook:build

# Serve the built site locally. `next start` does NOT work with output: export,
# because there is no server to start.
npx serve@latest out
```

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## 📄 License

This project is licensed under the MIT License.

## 🔗 Links

- [Documentation](https://sistine.weekendsuperhero.io)
- [GitHub Repository](https://github.com/Weekendsuperhero-io/sistine)
- [Issue Tracker](https://github.com/Weekendsuperhero-io/sistine/issues)

## 🙏 Acknowledgments

- Built with [shadcn/ui](https://ui.shadcn.com)
- Powered by [Radix UI](https://www.radix-ui.com)
- Inspired by filtered light, cut glass, and stone

---

Made with ❤️ by Weekend Superhero LLC · Based on [Glass UI](https://github.com/crenspire/glass-ui) by Crenspire Technologies (MIT)
