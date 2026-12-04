/**
 * Deep night: at night every tint's wash, the tonal gloss and the border go deep, so white text reads on
 * dark tint. By day nothing moved (vibrant day later moved day on purpose; see the snapshot below).
 *
 * Measured from the shipped CSS through tests/theme-cascade (the cascade, var() and the engine's math),
 * on <html> in each page mode with each preset, and on a preset scoped inside a dark page.
 *
 *   - Day is pinned to a snapshot (tests/fixtures/deep-night-day.json): the wash, the lustre wash, the
 *     tonal gloss, the backing under sheer glass, the opaque card's floor, the edges, the three role fills,
 *     the focus ring and the text the fills carry, on every preset, by value. Taken from 18568e6's partials
 *     for deep night (which moved no day value), and regenerated for vibrant day, which deliberately moved
 *     day's backing, gloss and wash (tests/vibrant-day.test.ts; the commit lists every change). Regenerate
 *     it only for a deliberate day-mode change, from the tree it should describe:
 *       UPDATE_DAY_SNAPSHOT=1 THEME_ROOT=<a checkout's root> bun run test:dom tests/deep-night.test.ts
 *   - Night: the wash and the tonal gloss take the darker of their own lightness and the night depth
 *     (35), so a preset already deeper keeps its own (Onyx's wash, 16). The wash keeps its hue and stays
 *     inside sRGB at that depth: its cap follows the hue (tokens.css), so none is clipped and none is
 *     greyed to a shared number, and lib/oklch-utils' nightWashCap evaluates the same cap.
 *   - The night role tokens (edges, fills) sit where tokens.css places them and are reset at every tint
 *     scope, so a nested preset never inherits its page preset's night values.
 */
import { readFileSync, writeFileSync } from "node:fs";
import browserslist from "browserslist";
import { browserslistToTargets, transform } from "lightningcss";
import { describe, expect, it } from "vitest";
import { maxSrgbChroma, NIGHT_WASH_CAP, nightWashCap } from "@/lib/oklch-utils";
import { compile } from "../scripts/lib/css-math.mjs";
import { expectWithin, worstDifference } from "./sweep";
import {
  colorOf,
  computedVars as computedVarsOf,
  html,
  type ModelElement,
  numberOf,
  presetAliases,
  presetNames,
  type ResolvedOklch,
  SCOPE_SELECTOR,
  themeTokenCss,
} from "./theme-cascade";

const SNAPSHOT = "tests/fixtures/deep-night-day.json";
const NIGHT_DEPTH = 24;
/** The tokens deep night touches, and the shipped day value of each one. */
const TOKENS = {
  wash: "--glass-tint-wash",
  lustreWash: "--glass-lustre-tint-wash",
  gloss: "--glass-gloss-ink-tonal",
  backing: "--glass-solidify-bg",
  opaque: "--glass-opaque-bg",
  border: "--border",
  input: "--input",
  accent: "--accent",
  secondary: "--secondary",
  muted: "--muted",
  ring: "--ring",
  sidebarRing: "--sidebar-ring",
  accentForeground: "--accent-foreground",
  secondaryForeground: "--secondary-foreground",
  /* The status inks (an Alert's words on its status tint): day-only values here, the night ones in
     tests/night-snapshot.test.ts. */
  destructiveInk: "--destructive-ink",
  infoInk: "--info-ink",
  successInk: "--success-ink",
  warningInk: "--warning-ink",
} as const;
type Surfaces = Record<keyof typeof TOKENS, ResolvedOklch>;

const round = (n: number) => Math.round(n * 1e6) / 1e6;
/** Every ten-thousandth of a degree within 0.01° of each cusp the cap is cut at, in each turn from -720 to
 *  1080: the cut lines are steep, and the blue cusp is a step, so an overshoot there is a band narrower
 *  than a tenth of a degree (scripts/check-gamut.mjs [guard] samples the CSS the same way). */
const CUSP_SAMPLES = [
  ...new Set(
    NIGHT_WASH_CAP.groups
      .flatMap((g) => [
        g.from[0],
        g.to[0],
      ])
      .map((h) => Math.round((((h % 360) + 360) % 360) * 1000) / 1000),
  ),
].flatMap((cusp) =>
  Array.from(
    {
      length: 5 * 201,
    },
    (_, i) => cusp + 360 * (Math.floor(i / 201) - 2) + ((i % 201) - 100) / 10000,
  ),
);
const surfaces = (chain: ModelElement[]): Surfaces =>
  Object.fromEntries(
    Object.entries(TOKENS).map(([key, token]) => {
      const c = colorOf(token, chain);
      return [
        key,
        {
          l: round(c.l),
          c: round(c.c),
          h: round(c.h),
          a: round(c.a),
        },
      ];
    }),
  ) as Surfaces;

/** The default tint (no attribute) and every named preset, jewels, frescoes and status tints alike. */
const SCOPES: Array<string | undefined> = [
  undefined,
  ...presetNames(),
];
const label = (tint: string | undefined) => tint ?? "(default)";

describe("deep night: day is pinned", () => {
  const day = Object.fromEntries(
    SCOPES.map((t) => [
      label(t),
      surfaces(html(false, t)),
    ]),
  );
  if (process.env.UPDATE_DAY_SNAPSHOT === "1") writeFileSync(SNAPSHOT, `${JSON.stringify(day, null, 2)}\n`);
  const before = JSON.parse(readFileSync(SNAPSHOT, "utf8")) as Record<string, Surfaces>;

  it("covers every preset the snapshot was taken over", () => {
    expect(Object.keys(day).sort()).toEqual(Object.keys(before).sort());
  });

  it.each(SCOPES.map(label))("%s: the day wash, gloss, backing, edges, fills and ring equal the snapshot", (name) => {
    expect(day[name]).toEqual(before[name]);
  });

  it("leaves the night depth at 100 by day, so the min never binds", () => {
    for (const t of SCOPES) expect(numberOf("--glass-night-depth", html(false, t)), label(t)).toBe(100);
  });
});

describe("deep night: night goes deep", () => {
  it.each(SCOPES.map(label))(
    "%s: the night wash sits at the darker of its own lightness and 24, while tonal gloss keeps its own lightness",
    (name) => {
      const tint = name === "(default)" ? undefined : name;
      const night = html(true, tint);
      const own = numberOf("--glass-wash-l", night);
      const wash = colorOf(TOKENS.wash, night);
      expect(wash.l, "the night wash is no lighter than the depth").toBeLessThanOrEqual(NIGHT_DEPTH);
      expect(wash.l, "the darker of its own lightness and the depth").toBeCloseTo(Math.min(own, NIGHT_DEPTH), 6);
      expect(colorOf(TOKENS.lustreWash, night).l).toBeCloseTo(wash.l, 6);
      const glossOwn = numberOf("--glass-gloss-l", night);
      expect(colorOf(TOKENS.gloss, night).l).toBeCloseTo(glossOwn, 6);
    },
  );

  it("keeps Onyx's own deeper wash (16), rather than lifting it to the depth", () => {
    expect(colorOf(TOKENS.wash, html(true, "onyx")).l).toBeCloseTo(16, 6);
    expect(colorOf(TOKENS.wash, html(false, "onyx")).l).toBeCloseTo(16, 6);
  });

  it.each(SCOPES.map(label))("%s: the night wash keeps its hue, inside sRGB, at its own hue's ceiling", (name) => {
    const tint = name === "(default)" ? undefined : name;
    const night = html(true, tint);
    const wash = colorOf(TOKENS.wash, night);
    const ask = numberOf("--glass-tint-c", night) * numberOf("--glass-wash-c-mult", night);
    const ceiling = maxSrgbChroma(wash.l, wash.h);
    expect(wash.h, "hue kept").toBeCloseTo(numberOf("--glass-tint-h", night), 6);
    expect(wash.c, `C ${wash.c} against the L${wash.l} ceiling ${ceiling.toFixed(4)}: clipped`).toBeLessThanOrEqual(ceiling);
    /* Not greyed: a preset asks for colour, and gets all of it its hue can hold at this depth. A shared
       cap sized for the tightest hue would deliver lapis a quarter of its ceiling. */
    expect(wash.c, `C ${wash.c}: greyed below its own ceiling ${ceiling.toFixed(4)} (ask ${ask.toFixed(4)})`).toBeGreaterThanOrEqual(
      0.95 * Math.min(ask, ceiling),
    );
  });

  it("deepens a preset scoped inside a dark page the same way", () => {
    for (const tint of presetNames()) {
      const scoped: ModelElement[] = [
        ...html(true),
        {
          attrs: {
            "data-glass-tint": tint,
          },
        },
      ];
      expect(colorOf(TOKENS.wash, scoped), tint).toEqual(colorOf(TOKENS.wash, html(true, tint)));
    }
  });
});

/** <html class="dark"> with a custom colour inline, the way the switcher applies one (hue, chroma, alpha). */
const customNight = (h: number, c = 0.09, parentTint?: string): ModelElement[] => [
  ...html(true, parentTint),
  {
    attrs: {
      "data-glass-tint": "",
    },
    style: {
      "--glass-tint-h": String(h),
      "--glass-tint-c": String(c),
      "--glass-tint-a": "0.5",
    },
  },
];

describe("deep night: the night wash cap follows the hue", () => {
  it("evaluates, in CSS, to exactly lib/oklch-utils' nightWashCap from -720 to 1080", () => {
    /* The mirror AutoForeground models a custom colour's wash with. A drag's snapshot carries only the
       hue, so if the two drift, text is solved against a wash the browser does not paint. Past 0–360 on
       purpose: the harmonic hues are the theme's plus up to 270, and a consumer tints scopes with them. */
    /* The cascade once, with the hue left as a placeholder, compiled once (scripts/lib/css-math compile,
       held to evaluate by tests/css-math.test.ts), then evaluated at every tenth of a degree and every cusp
       sample: resolving the cascade, or even re-parsing the expression, 21,000 times is what timed out. */
    const expr = computedVarsOf(customNight("HUE" as unknown as number)).get("--glass-wash-c-max");
    if (!expr) throw new Error("--glass-wash-c-max does not compute on a custom night scope");
    const cap = compile(expr, [
      "HUE",
    ]);
    const hues = [
      ...Array.from(
        {
          length: 18001,
        },
        (_, i) => (i - 7200) / 10,
      ),
      ...CUSP_SAMPLES,
    ];
    /* toBeCloseTo(…, 9)'s bound, at the worst of the 21,016 hues, with every value on both sides finite
       (tests/sweep: a worst-of that a NaN cannot slip past). */
    expectWithin(
      worstDifference(
        hues,
        (h) =>
          cap({
            HUE: h,
          }).v,
        nightWashCap,
      ),
      5e-10,
      "CSS and nightWashCap",
    );
    // And the full cascade agrees with the placeholder route at a few hues.
    for (const h of [
      -500,
      0,
      264.2,
      430,
      999,
    ])
      expect(numberOf("--glass-wash-c-max", customNight(h)), `h${h}`).toBeCloseTo(nightWashCap(h), 9);
  });

  it("never passes the L35 sRGB ceiling, and holds at least 90% of it at every whole degree, at any hue", () => {
    const ceilingAt = (h: number) => maxSrgbChroma(NIGHT_DEPTH, ((h % 360) + 360) % 360);
    let lo = Number.POSITIVE_INFINITY;
    for (let h = -720; h <= 1080; h++) {
      const cap = nightWashCap(h);
      expect(cap, `h${h}: past the ceiling`).toBeLessThanOrEqual(ceilingAt(h));
      lo = Math.min(lo, cap / ceilingAt(h));
    }
    expect(lo).toBeGreaterThanOrEqual(0.9);
    // At the cusps, the ceiling only: between the blue step and its cusp (0.00023°) the cap dips to 88%.
    for (const h of CUSP_SAMPLES) expect(nightWashCap(h), `h${h}: past the ceiling`).toBeLessThanOrEqual(ceilingAt(h));
  });

  it("keeps a harmonic hue past 360 coloured: a tool card at theme 250 + 180 = 430 is h70", () => {
    /* The reported case: the tint hue is a harmony hue the consumer did not wrap. Before the wrap every
       tangent was negative out here and the cap clamped the wash to chroma 0. */
    const card = colorOf(TOKENS.wash, customNight(430, 0.07));
    expect(card.c).toBeCloseTo(Math.min(0.07 * 2.5, nightWashCap(70)), 9);
    expect(card.c).toBeGreaterThan(NIGHT_WASH_CAP.floor);
    for (const h of [
      -120,
      -96,
      390,
      420,
      630,
      750,
    ]) {
      expect(nightWashCap(h), `h${h}`).toBeGreaterThanOrEqual(NIGHT_WASH_CAP.floor);
      expect(nightWashCap(h), `h${h} is h${h - 360 * Math.floor(h / 360)}`).toBeCloseTo(nightWashCap(h - 360 * Math.floor(h / 360)), 5);
    }
  });

  it("gives a custom colour its own hue's cap, not a shared number, even inside a preset page", () => {
    /* A custom blue at h267 holds ~0.1563 at L24; a flat floor guard (0.039) would deliver a quarter of
       it. A 1° drag off lapis makes it a custom tint, and its wash must keep its own hue ceiling. */
    const blue = colorOf(TOKENS.wash, customNight(267, 0.085));
    expect(blue.c).toBeCloseTo(nightWashCap(267), 6);
    expect(blue.c).toBeGreaterThan(0.15);
    /* Inside a lapis page, a scoped custom cyan takes its own hue's cap, never lapis's wider one. */
    const cyan = colorOf(TOKENS.wash, customNight(190, 0.09, "lapis"));
    expect(cyan.c).toBeCloseTo(nightWashCap(190), 9);
    expect(cyan.c).toBeLessThanOrEqual(maxSrgbChroma(NIGHT_DEPTH, 190));
  });

  it("is generated as three tangent arcs cut at the three cusps", () => {
    // The structure tokens.css and the fit script document; a reshaped table should say so here first.
    expect(NIGHT_WASH_CAP.groups.length).toBe(4);
    expect(NIGHT_WASH_CAP.cut).toBe(200);
    expect(NIGHT_WASH_CAP.floor).toBe(0.039);
  });

  it.each([
    [
      "the hue-following caps rule",
      ':root,\n[data-glass-tint],\n[data-mode="inverse"],\n[data-mode="night"] {',
    ],
    [
      "the night token rule",
      '.dark,\n.dark[data-glass-tint],\n.dark [data-glass-tint]:not(:where([data-mode="inverse"], [data-mode="inverse"] *)),\n:root [data-mode="inverse"]:not(:where(.dark, .dark *, :root[data-glass-tint="onyx"] *)),\n:root [data-mode="night"],\n[data-mode="inverse"]:not(:where(.dark, .dark *, :root[data-glass-tint="onyx"] *)) [data-glass-tint],\n[data-mode="night"] [data-glass-tint] {',
    ],
  ])("ships as written: Lightning CSS leaves every number in %s as it is", (_, opener) => {
    /* The build minifies with Lightning CSS, which rounds a long number (it shipped 1800000/π as 572958, so
       the browser's cap was not the one checked, by up to 6.9e-4 at the blue cusp). The rules are written
       in numbers it keeps, so the source, the mirrors and the checks all evaluate what ships. Minified as
       the build does, for the package's browserslist. */
    const tokens = readFileSync("app/theme/tokens.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const start = tokens.indexOf(opener);
    expect(start, `${opener} not found in tokens.css`).toBeGreaterThan(-1);
    const rule = tokens.slice(start, tokens.indexOf("\n}", start) + 2);
    expect(rule).toContain("-c-max:");
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    const built = transform({
      filename: "tokens.css",
      code: Buffer.from(rule),
      minify: true,
      targets: browserslistToTargets(browserslist(pkg.browserslist)),
    }).code.toString();
    const numbers = (css: string) =>
      [
        ...css.matchAll(/(?<![\w.-])-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi),
      ].map(([n]) => Number(n));
    const shipped = numbers(built);
    expect(shipped.length).toBeGreaterThan(100);
    expect(shipped).toEqual(numbers(rule));
  });
});

describe("deep night: the night role tokens", () => {
  /* Placed against the deep floor (tokens.css, the night token rule); scripts/check-contrast.mjs [edge] and
     [role] hold what they measure, this pins where they sit. Onyx (an L16 floor) and moonstone (L41–46)
     state their own. */
  const NIGHT_L: Record<string, Partial<Record<"border" | "input" | "accent" | "secondary" | "muted", number>>> = {
    "": {
      border: 62,
      input: 62,
      accent: 35,
      secondary: 34,
      muted: 14,
    },
    onyx: {
      border: 61,
      input: 61,
      accent: 28,
      secondary: 24,
      muted: 24,
    },
    moonstone: {
      border: 74,
      input: 74,
      accent: 45,
      secondary: 45,
      muted: 24,
    },
    /* The four frescoes' night lines: their lit night sheets lift the card under the line, so each raises its
       own past the app-wide 62 to clear WCAG's 3:1 (check-contrast [edge]); their fills keep the night's. */
    sistine: {
      border: 76,
      input: 76,
    },
    gloaming: {
      border: 76,
      input: 76,
    },
    aurora: {
      border: 78,
      input: 78,
    },
    hero: {
      border: 81,
      input: 81,
    },
  };
  const expected = (t: string | undefined, role: "border" | "input" | "accent" | "secondary" | "muted") =>
    NIGHT_L[t ?? ""]?.[role] ?? (NIGHT_L[""][role] as number);

  it.each(SCOPES.map(label))("%s: the edges and fills sit where the night places them", (name) => {
    const t = name === "(default)" ? undefined : name;
    for (const role of [
      "border",
      "input",
      "accent",
      "secondary",
      "muted",
    ] as const) {
      expect(colorOf(TOKENS[role], html(true, t)).l, `${name} ${role}`).toBeCloseTo(expected(t, role), 6);
    }
  });

  it("puts the strong ink on the night accent and secondary fills, and a lit ring on the deep floor", () => {
    const night = computedVarsOf(html(true, "lapis"));
    expect(night.get("--accent-foreground")).toBe(night.get("--foreground-strong"));
    expect(night.get("--secondary-foreground")).toBe(night.get("--foreground-strong"));
    expect(colorOf(TOKENS.ring, html(true, "lapis")).l).toBeCloseTo(80, 6);
    expect(colorOf(TOKENS.ring, html(true, "lapis")).c).toBeLessThanOrEqual(maxSrgbChroma(80, 250));
  });

  it("resets them at every tint scope, so a nested preset never takes its page preset's night values", () => {
    const nested = (page: string, section: string): ModelElement[] => [
      ...html(true, page),
      {
        attrs: {
          "data-glass-tint": section,
        },
      },
    ];
    for (const [page, section] of [
      [
        "moonstone",
        "lapis",
      ],
      [
        "onyx",
        "aventurine",
      ],
      [
        "lapis",
        "moonstone",
      ],
      [
        "lapis",
        "onyx",
      ],
      [
        "moonstone",
        "onyx",
      ],
      /* The neon city sets its night lines through knobs registered non-inheriting: a scope inside it keeps
         the shared lines, or its own. */
      [
        "hero",
        "lapis",
      ],
      [
        "hero",
        "aurora",
      ],
    ]) {
      for (const role of [
        "border",
        "input",
        "accent",
        "secondary",
        "muted",
      ] as const) {
        expect(colorOf(TOKENS[role], nested(page, section)).l, `${section} inside a ${page} page: ${role}`).toBeCloseTo(expected(section, role), 6);
      }
    }
  });

  it("takes the neon city's night ink alpha on its own scope only, never by day, and a consumer's own alpha wins at any depth", () => {
    /* --brd-ink paints var(--glass-border-ink-a, var(--glass-border-ink-default-a, 0.5)) (utilities.css): the
       consumer's override if any scope sets it, else the theme's default, which the night rule takes from a
       preset's knob. The theme itself never declares --glass-border-ink-a. The model restates that formula, so
       it is held to the shipped declaration: a floor (max()) or a lost fallback there fails here. */
    const brdInk = /--brd-ink:\s*([^;]+);/.exec(readFileSync("app/theme/utilities.css", "utf8"))?.[1].replace(/\s+/g, " ");
    expect(brdInk).toBe(
      "color-mix(in oklch, var(--foreground) calc(var(--glass-border-ink-a, var(--glass-border-ink-default-a, 0.5)) * 100%), transparent)",
    );
    const inkA = (chain: ModelElement[]) => {
      const v = computedVarsOf(chain);
      if (v.has("--glass-border-ink-a")) return numberOf("--glass-border-ink-a", chain);
      return v.has("--glass-border-ink-default-a") ? numberOf("--glass-border-ink-default-a", chain) : 0.5;
    };
    const lapis = (style?: Record<string, string>): ModelElement => ({
      attrs: {
        "data-glass-tint": "lapis",
      },
      ...(style
        ? {
            style,
          }
        : {}),
    });
    const inside = (page: string, dark: boolean): ModelElement[] => [
      ...html(dark, page),
      lapis(),
    ];
    /* A consumer's override on <html> itself (an ancestor of every scope), or on an element inside the scope. */
    const withOwn = (chain: ModelElement[], at: "ancestor" | "descendant", a: string): ModelElement[] => {
      if (at === "descendant")
        return [
          ...chain,
          {
            attrs: {},
            style: {
              "--glass-border-ink-a": a,
            },
          },
        ];
      const [root, ...rest] = chain;
      return [
        {
          ...root,
          style: {
            ...root.style,
            "--glass-border-ink-a": a,
          },
        },
        ...rest,
      ];
    };
    expect(computedVarsOf(html(true, "hero")).has("--glass-border-ink-a")).toBe(false);
    expect(inkA(html(true, "hero"))).toBeCloseTo(0.62, 9);
    expect(inkA(inside("hero", true))).toBeCloseTo(0.55, 9);
    expect(inkA(html(true, "lapis"))).toBeCloseTo(0.55, 9);
    expect(inkA(html(true))).toBeCloseTo(0.55, 9);
    /* The consumer's alpha wins over the neon city's night 0.62, lower or higher, set above or below it. */
    for (const a of [
      "0.3",
      "0",
      "0.8",
    ]) {
      for (const at of [
        "ancestor",
        "descendant",
      ] as const) {
        expect(inkA(withOwn(html(true, "hero"), at, a)), `hero night, ${at} ${a}`).toBeCloseTo(Number(a), 9);
        expect(inkA(withOwn(inside("hero", true), at, a)), `lapis in hero night, ${at} ${a}`).toBeCloseTo(Number(a), 9);
        expect(inkA(withOwn(html(false, "hero"), at, a)), `hero day, ${at} ${a}`).toBeCloseTo(Number(a), 9);
      }
    }
    /* Set on a scope between the page and the line: a tint scope nested in the neon city keeps it below. */
    expect(
      inkA([
        ...html(true, "hero"),
        lapis({
          "--glass-border-ink-a": "0.3",
        }),
        {
          attrs: {
            "data-glass-tint": "aurora",
          },
        },
      ]),
    ).toBeCloseTo(0.3, 9);
    /* Set strictly above the neon city: a lapis page carries the consumer's 0.3 and the neon city is scoped
       inside it. Without the consumer's value, that nested neon city scope reads its own knob. */
    const neonIn = (chain: ModelElement[]): ModelElement[] => [
      ...chain,
      {
        attrs: {
          "data-glass-tint": "hero",
        },
      },
    ];
    expect(inkA(neonIn(withOwn(html(true, "lapis"), "ancestor", "0.3")))).toBeCloseTo(0.3, 9);
    expect(inkA(neonIn(html(true, "lapis")))).toBeCloseTo(0.62, 9);
    /* By day the knobs are read by nothing: the neon city's lines and ink are the shared day values. */
    expect(inkA(html(false, "hero"))).toBeCloseTo(0.55, 9);
    expect(inkA(html(false, "lapis"))).toBeCloseTo(0.55, 9);
    expect(colorOf(TOKENS.border, html(false, "hero")).l).toBeCloseTo(colorOf(TOKENS.border, html(false, "lapis")).l, 9);
    expect(colorOf(TOKENS.input, html(false, "hero")).l).toBeCloseTo(colorOf(TOKENS.input, html(false, "lapis")).l, 9);
  });

  it("leaves day's nesting as it was: a section inside an Onyx page still inherits Onyx's day edges", () => {
    /* Day is out of scope by mandate, inheritance included: by day nothing resets, as before deep night. */
    const lapisInOnyx: ModelElement[] = [
      ...html(false, "onyx"),
      {
        attrs: {
          "data-glass-tint": "lapis",
        },
      },
    ];
    expect(colorOf(TOKENS.border, lapisInOnyx).l).toBeCloseTo(38, 6);
    expect(colorOf(TOKENS.input, lapisInOnyx).l).toBeCloseTo(30, 6);
  });
});

describe("a renamed preset's old id is an alias", () => {
  /* The neon city fresco was `muse` until the product it is named for became HERO. Its block carries both
     names, so a page that still says data-glass-tint="muse" computes what a hero page does. */
  const section = (page: ModelElement[], tint: string): ModelElement[] => [
    ...page,
    {
      attrs: {
        "data-glass-tint": tint,
      },
    },
  ];
  const sorted = (vars: Map<string, string>) =>
    [
      ...vars,
    ].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  it("is muse for hero, and is not listed as a preset of its own", () => {
    expect(presetAliases()).toEqual([
      [
        "muse",
        "hero",
      ],
    ]);
    expect(presetNames()).toContain("hero");
    expect(presetNames()).not.toContain("muse");
  });

  it.each([
    [
      "day",
      false,
    ],
    [
      "night",
      true,
    ],
  ])("by %s, muse computes every theme variable hero does: on <html>, as a section, and around a section", (_mode, dark) => {
    const page = computedVarsOf(html(dark, "hero"));
    // The block is in play: the fresco's own hues, sheet and (at night) lines, not the default tint's.
    expect(page.get("--glass-tint-h")).toBe("230");
    expect(page.get("--glass-fg-h")).toBe("290");
    expect(page.get("--glass-crystal-fresco")).toContain("linear-gradient");
    expect(page.size).toBeGreaterThan(100);
    expect(sorted(computedVarsOf(html(dark, "muse")))).toEqual(sorted(page));
    expect(sorted(computedVarsOf(html(dark, "muse")))).not.toEqual(sorted(computedVarsOf(html(dark))));
    for (const outer of [
      undefined,
      "lapis",
    ])
      expect(sorted(computedVarsOf(section(html(dark, outer), "muse"))), `inside ${label(outer)}`).toEqual(
        sorted(computedVarsOf(section(html(dark, outer), "hero"))),
      );
    // A scope nested in it keeps the shared night lines either way (the knobs do not inherit).
    expect(sorted(computedVarsOf(section(html(dark, "muse"), "lapis")))).toEqual(sorted(computedVarsOf(section(html(dark, "hero"), "lapis"))));
  });

  it("matches in a real stylesheet too: the DOM cascades the same declarations onto either name", () => {
    const style = document.createElement("style");
    style.textContent = themeTokenCss();
    document.head.append(style);
    const root = document.documentElement;
    const names = [
      "--glass-tint-h",
      "--glass-fg-h",
      "--glass-tint-c",
      "--glass-tint-a",
      "--glass-wash-l",
      "--glass-wash-c-max",
      "--glass-bg",
      "--glass-frosted-bg",
      "--glass-crystal-fresco",
      "--night-border-l",
      "--night-input-l",
      "--night-border-ink-a",
    ];
    const read = (tint: string, dark: boolean) => {
      root.dataset.glassTint = tint;
      root.classList.toggle("dark", dark);
      const cs = getComputedStyle(root);
      return names.map((n) => cs.getPropertyValue(n).trim());
    };
    try {
      for (const dark of [
        false,
        true,
      ]) {
        const hero = read("hero", dark);
        expect(hero[0]).toBe("230");
        expect(hero.every((v) => v !== "")).toBe(true);
        expect(read("muse", dark)).toEqual(hero);
        expect(read("lapis", dark)).not.toEqual(hero);
      }
    } finally {
      style.remove();
      delete root.dataset.glassTint;
      root.classList.remove("dark");
    }
  });
});

describe("the token-selector pattern the cascade helper filters with", () => {
  it("matches the selector shapes the theme uses, and nothing else", () => {
    for (const s of [
      ":root",
      ".dark",
      '[data-glass-tint="lapis"]',
      "[data-glass-tint]",
      '[data-gloss="hue"]',
      ".dark [data-glass-tint]",
      '.dark[data-glass-tint="onyx"]',
      ':root .dark [data-glass-tint="lapis"][data-gloss="hue"] ',
      "[data-gloss-shape]",
      '[data-gloss="white"][data-gloss-shape="frame"]',
    ]) {
      expect(SCOPE_SELECTOR.test(s), s).toBe(true);
    }
    for (const s of [
      " :root",
      ".dark > [data-glass-tint]",
      "html",
      '[data-glass-tint="Lapis"]',
      ".darker",
      "",
    ]) {
      expect(SCOPE_SELECTOR.test(s), s).toBe(false);
    }
  });

  // The four inputs code scanning named for the earlier nested-repeat form: a run of one token that then
  // fails to match. The earlier form took about 1 s on 26 tokens (4x per two more), so 26 is enough to fail
  // it here rather than hang; a pattern with one way to match answers in microseconds.
  it("rejects a long run of tokens that fails at the end without backtracking", () => {
    for (const run of [
      ":root",
      ".dark",
      '[data-glass-tint="a"]',
      '[data-gloss="a"]',
    ]) {
      const input = `${run.repeat(26)}!`;
      const start = performance.now();
      expect(SCOPE_SELECTOR.test(input)).toBe(false);
      expect(performance.now() - start).toBeLessThan(50);
    }
  });
});
