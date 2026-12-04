"use client";

import * as React from "react";
import { FG_EVENT } from "@/components/auto-foreground";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { GLASS_TINT_PAIRS as PAIRS, GLASS_TINT_PRESETS as PRESETS } from "@/lib/glass-presets";
import { cn } from "@/lib/utils";

// Persistence shared with earlier versions: ROOT_KEY = the chosen base ("selenite" | preset | "custom"),
// CUSTOM_KEY = the live {h,c,a} so a tweaked tint restores exactly.
const ROOT_KEY = "sistine-glass-tint";
const CUSTOM_KEY = "sistine-glass-tint-custom";
const OPACITY_KEY = "sistine-glass-opacity";
/* Mirrors the --glass-opacity fallback in @utility glass (app/theme/utilities.css). The slider has to
   START where the stylesheet already is, or the readout lies about the surface until you drag it. */
const GLASS_OPACITY_DEFAULT = 0.7;
const DIFFUSE_KEY = "sistine-glass-diffuse";
const STAINED_KEY = "sistine-glass-stained";

/** Material identity blur radii (engine.css defaults). The site-wide Diffuse slider raises each token
 * to max(identity, floor) — the max() is done HERE in JS because no engine reliably evaluates math
 * inside filter chains; the pins keep reading the tokens through plain var() (renders everywhere). */
const BLUR_TOKENS: Record<string, number> = {
  "--blur": 10,
  "--blur-sm": 4,
  "--blur-lg": 20,
  "--blur-frosted": 25,
  "--blur-crystal": 2,
  "--blur-lustre": 2,
};

function applyDiffuse(floor: number) {
  const root = document.documentElement;
  for (const [token, identity] of Object.entries(BLUR_TOKENS)) {
    if (floor > identity) root.style.setProperty(token, `${floor}px`);
    else root.style.removeProperty(token);
  }
}
const OPAQUE_L_KEY = "sistine-glass-opaque-l";
const ONYX_L_KEY = "sistine-glass-onyx-l";
/* Storage keys keep their opaque-era names so a saved outline survives the move to all materials. */
const OUTLINE_KEY = "sistine-glass-opaque-outline";
const OUTLINE_W_KEY = "sistine-glass-opaque-outline-w";
const ACCENT_KEY = "sistine-accent";

/** Outline weight → the --glass-outline-w page var (hairline = unset → each material's own hairline).
 * Same ladder as the border axis (glass-border-rim/-frame); an element-level rim/frame beats this. */
const OUTLINE_WEIGHTS = {
  hairline: null,
  rim: "2px",
  frame: "4px",
} as const;
type OutlineWeight = keyof typeof OUTLINE_WEIGHTS;

/** Accent harmony styles → hue offsets from the harmony origin (base hue first), mirroring the CSS --hue-*
 * anchors in app/theme/engine.css. Hues are computed in JS (not read from the CSS vars) so the swatches can
 * preview + apply an accent even before it is switched on. */
const HARMONIES = {
  complement: [
    0,
    180,
  ],
  analogous: [
    0,
    -30,
    30,
  ],
  split: [
    0,
    150,
    210,
  ],
  triad: [
    0,
    120,
    240,
  ],
  tetrad: [
    0,
    60,
    180,
    240,
  ],
  square: [
    0,
    90,
    180,
    270,
  ],
} as const;
type Harmony = keyof typeof HARMONIES;

/**
 * Each preset is just a starting point — hue + chroma (OKLCH) — that the sliders below can then adjust.
 * "Moonstone" is a warm, very-low-chroma off-white you can nudge further with the Chroma slider. "Sistine" is
 * bespoke: it sets data-glass-tint so its four-jewel --glass-bg applies; its border / accent still respond
 * to the sliders via the inline tint vars.
 *
 * IMPORTANT: applyTint() INLINES h/c/a onto <html>, which shadows the [data-glass-tint] CSS block. For the
 * frescoes (sistine/hero/aurora/gloaming) the h/c/a here MUST stay identical to those CSS blocks in
 * app/globals.css (the CSS is the fallback for static, no-switcher consumers) — otherwise the demo and a
 * static page render different fresco surfaces.
 */

type PairId = (typeof PAIRS)[number]["id"];
type PresetValue = (typeof PRESETS)[number]["value"] | PairId | "custom";

/** The preset a day/night pair wears right now: its night preset in dark mode, its day preset otherwise. */
function pairPreset(id: string) {
  const pair = PAIRS.find((p) => p.id === id);
  if (!pair) return undefined;
  const value = document.documentElement.classList.contains("dark") ? pair.night : pair.day;
  return PRESETS.find((p) => p.value === value);
}

// Renamed presets: the chakra stones (emerald→aventurine, bone→moonstone, neutral→selenite) and the neon
// city fresco (muse→hero). A stored old name maps to its new preset, so a returning visitor keeps their tint
// instead of falling back to the default, and the mount effect writes the new name back to storage.
const LEGACY_TINTS: Record<string, PresetValue> = {
  emerald: "aventurine",
  bone: "moonstone",
  neutral: "selenite",
  muse: "hero",
};

// Presets that own a bespoke [data-glass-tint] block in globals.css (own --glass-bg / dark overrides) rather
// than just driving the tint vars — so they need the data-glass-tint ATTRIBUTE set to hook those rules: the
// frescoes (Sistine / HERO / Aurora / Gloaming) + moonstone (dark-mode wash/opaque override → pale "dark moonstone").
const BESPOKE = new Set<string>([
  "sistine",
  "hero",
  "aurora",
  "gloaming",
  "moonstone",
]);

/** `a: null` = let CSS own the wash alpha. Named presets now split --glass-tint-a per MODE (a wash near
 *  that mode's floor tolerates far more alpha than one far from it — see presets.css), and an inline value
 *  shadows BOTH blocks, which would collapse the split back to one number. So a preset passes null and the
 *  attribute does the work; only a CUSTOM tint, which has no CSS block to read from, inlines its own. */
function applyTint(h: number, c: number, a: number | null, tint: string | null) {
  const root = document.documentElement;
  if (tint) {
    root.dataset.glassTint = tint;
  } else {
    delete root.dataset.glassTint;
  }
  root.style.setProperty("--glass-tint-h", String(h));
  root.style.setProperty("--glass-tint-c", String(c));
  if (a === null) root.style.removeProperty("--glass-tint-a");
  else root.style.setProperty("--glass-tint-a", String(a));
  // Harmonic anchor: the two hue-less themes — selenite (chroma 0) and moonstone — anchor the color wheel at 0°
  // for a colorful red-based harmony; every other tint lets --harmony-h default to the content hue. Still set
  // HERE rather than via CSS even though named presets now carry a data-glass-tint attribute, because a CUSTOM
  // tint has no attribute and can still be dragged to chroma 0 — keying on CHROMA, the single colorfulness
  // master (surfaces + text + harmonics), covers the preset and the custom path with one rule.
  if (c === 0 || tint === "moonstone") {
    root.style.setProperty("--harmony-h", "0");
  } else {
    root.style.removeProperty("--harmony-h");
  }
  // The re-band nudge now comes from emitFg() in the handlers — it carries a JS snapshot so AutoForeground
  // can skip the getComputedStyle forced reflow — so applyTint no longer dispatches here.
}

/** Optional user accent (hue + vividness). When on, pins --accent-h/--accent-c on <html> so --glass-accent
 *  and AutoForeground's hue-less text (selenite + moonstone) follow the chosen color; off clears them. Fires the
 *  fg event so AutoForeground re-bands (APCA-safe) on change. */
function applyAccent(on: boolean, ah: number, ac: number) {
  const root = document.documentElement;
  if (on) {
    root.style.setProperty("--accent-h", String(ah));
    root.style.setProperty("--accent-c", String(ac));
  } else {
    root.style.removeProperty("--accent-h");
    root.style.removeProperty("--accent-c");
  }
}

// Hand AutoForeground its inputs directly (no DOM read-back) so the hot path — tint / accent / lightness
// drags — skips the getComputedStyle forced reflow. Frescoes resolve --glass-fg-h in CSS per-mode, so JS
// can't snapshot them: send no detail there and let AutoForeground fall back to reading the DOM (rare).
const FRESCOES = new Set([
  "sistine",
  "hero",
  "aurora",
  "gloaming",
]);
/* A named preset's own wash knobs, as the stylesheet resolves them on <html> (its --glass-wash-l, and the
   day --glass-wash-c-max it pins where its wash is not at the default L72: lapis paints 0.2125 at L46, where
   the L72 fit a snapshot would otherwise fall back to allows 0.133). Read once per preset and mode, so a drag
   pays one style read rather than one per frame. The hue-following fits are registered as numbers
   (tokens.css), so a preset that pins no cap hands back the number its fit paints with, and that rides
   along too; a value that is not a plain number is left out, and AutoForeground evaluates its own mirror. */
const presetWash = new Map<string, Record<string, number>>();
function presetWashKnobs(base: PresetValue): Record<string, number> {
  if (base === "custom") return {};
  const root = document.documentElement;
  if (root.dataset.glassTint !== base) return {};
  const key = `${base}|${root.classList.contains("dark") ? "dark" : "light"}`;
  let knobs = presetWash.get(key);
  if (!knobs) {
    const cs = getComputedStyle(root);
    knobs = {};
    for (const name of [
      "--glass-wash-l",
      "--glass-wash-c-max",
    ]) {
      const v = cs.getPropertyValue(name).trim();
      if (/^[\d.]+%?$/.test(v)) knobs[name] = Number.parseFloat(v);
    }
    presetWash.set(key, knobs);
  }
  return knobs;
}

/** The snapshot emitFg hands AutoForeground: the tint, the lightness and the accent, plus a named preset's own
 *  wash knobs. Undefined for a fresco (see above). */
export function fgSnapshot(v: {
  h: number;
  c: number;
  a: number;
  base: PresetValue;
  l: number;
  accOn: boolean;
  accH: number;
  accC: number;
}): Record<string, number> | undefined {
  return FRESCOES.has(v.base)
    ? undefined
    : {
        "--glass-fg-h": v.h,
        "--glass-tint-h": v.h,
        "--glass-tint-c": v.c,
        "--glass-tint-a": v.a,
        "--harmony-h": v.c === 0 || v.base === "moonstone" ? 0 : v.h,
        "--glass-opaque-l": v.l,
        "--accent-h": v.accOn ? v.accH : Number.NaN,
        "--accent-c": v.accC,
        ...presetWashKnobs(v.base),
      };
}

function emitFg(v: { h: number; c: number; a: number; base: PresetValue; l: number; accOn: boolean; accH: number; accC: number }) {
  window.dispatchEvent(
    new CustomEvent(FG_EVENT, {
      detail: fgSnapshot(v),
    }),
  );
}

/** Per-mode tint-body lightness override ({light?, dark?}), stored as JSON under OPAQUE_L_KEY. Because
 *  --glass-opaque-l is mode-aware in CSS (93 light / 33.4 dark), L must be tracked separately per mode — a
 *  single global value would wash out the other mode. Old plain-number values parse to a non-object and are
 *  ignored, self-healing to the mode default. */
function lightnessKey() {
  return document.documentElement.dataset.glassTint === "onyx" ? ONYX_L_KEY : OPAQUE_L_KEY;
}

function readLmap(): {
  light?: number;
  dark?: number;
} {
  try {
    const raw = JSON.parse(localStorage.getItem(lightnessKey()) ?? "null");
    if (raw && typeof raw === "object") {
      const out: {
        light?: number;
        dark?: number;
      } = {};
      if (typeof raw.light === "number") out.light = raw.light;
      if (typeof raw.dark === "number") out.dark = raw.dark;
      return out;
    }
  } catch {
    // ignore malformed storage
  }
  return {};
}

/** A preset switch changes the lightness namespace too; remove the old inline override first. */
function restoreLightness() {
  const root = document.documentElement;
  const mode = root.classList.contains("dark") ? "dark" : "light";
  const stored = readLmap()[mode];
  if (typeof stored === "number" && Number.isFinite(stored)) root.style.setProperty("--glass-opaque-l", String(stored));
  else root.style.removeProperty("--glass-opaque-l");
  const computed = Number.parseFloat(getComputedStyle(root).getPropertyValue("--glass-opaque-l"));
  return Number.isFinite(computed) ? computed : root.dataset.glassTint === "onyx" ? 16 : mode === "dark" ? 22 : 93;
}

/** A swatch's paint, sized to the BORDER box. By default a background image is sized to the padding box but
 *  painted under the border too, by repeating it, so the chip's translucent 1px rim showed the far edge of
 *  the next tile: invisible on a solid or a soft gradient, a black arc on the white half of the hard-split
 *  day/night swatch. The box keyword sets origin and clip together, and suits a plain colour as well. */
const paint = (swatch: string) => `${swatch} border-box`;

/** One round swatch in the picker grid. */
function chip(key: string, label: string, swatch: string, active: boolean, onClick: () => void) {
  return (
    <button
      type="button"
      key={key}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "size-6 rounded-full border border-[var(--glass-border)] transition-transform active:scale-[0.96]",
        active ? "ring-2 ring-foreground/60" : "hover:scale-110",
      )}
      style={{
        background: paint(swatch),
      }}
    />
  );
}

/**
 * One unified glass-color control, in OKLCH terms: pick a preset (or dial a custom Hue) and adjust Chroma
 * (OKLCH C — the single "how colorful" master, driving surfaces + text + harmonics). Writes --glass-tint-h/c
 * inline on <html>; the tint alpha rides along from the chosen preset (no longer a knob — "Wash" is retired,
 * chroma 0 is the neutral signal). Sistine additionally toggles its bespoke data-glass-tint preset. Composes
 * with the theme + glass-style switchers.
 */
export function GlassTintSwitcher() {
  const [base, setBase] = React.useState<PresetValue>("amethyst");
  const [h, setH] = React.useState(250);
  const [c, setC] = React.useState(0);
  const [a, setA] = React.useState(0);
  const [opacity, setOpacity] = React.useState(GLASS_OPACITY_DEFAULT);
  const [diffuse, setDiffuse] = React.useState(0);
  const [stainedOn, setStainedOn] = React.useState(false);
  const [lightness, setLightness] = React.useState(90);
  const [outline, setOutline] = React.useState(false);
  const [outlineW, setOutlineW] = React.useState<OutlineWeight>("hairline");
  const [accentOn, setAccentOn] = React.useState(false);
  const [accentH, setAccentH] = React.useState(280);
  const [accentC, setAccentC] = React.useState(0.15);
  // Which harmony style the accent swatch row previews — pure UI state, intentionally not persisted.
  const [harmony, setHarmony] = React.useState<Harmony>("complement");

  React.useEffect(() => {
    const storedRaw = localStorage.getItem(ROOT_KEY);
    const legacy = storedRaw ? LEGACY_TINTS[storedRaw] : undefined;
    if (legacy) {
      try {
        localStorage.setItem(ROOT_KEY, legacy);
      } catch {
        // ignore storage failures
      }
    }
    const storedBase = ((legacy ?? storedRaw) as PresetValue | null) ?? "amethyst";
    // A stored day/night pair restores as the preset for the page's current mode.
    const preset = PRESETS.find((p) => p.value === storedBase) ?? pairPreset(storedBase);
    let nh = preset?.h ?? 250;
    let nc = preset?.c ?? 0.018;
    let na = preset?.a ?? 0;
    /* ONLY when custom is the active base. CUSTOM_KEY persists for good once the sliders have been
       touched, so reading it unconditionally meant one drag to a custom colour poisoned every later
       reload: the stored preset's own hue/chroma were overwritten by stale custom numbers, and the alpha
       got inlined on top — which is worse than it sounds, because an inline --glass-tint-a outranks BOTH
       [data-glass-tint="x"] and .dark[data-glass-tint="x"] at once and collapses the per-mode split to a
       single value (lapis is 0.13 light / 0.54 dark). The attribute still said the preset's name while
       nothing about the surface matched it. "A custom tint exists in storage" and "custom is selected"
       are different questions; only the second one licenses any of this. */
    if (storedBase === "custom") {
      try {
        const custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "null");
        if (custom && typeof custom.h === "number") {
          nh = custom.h;
          nc = custom.c;
          na = custom.a;
        }
      } catch {
        // ignore malformed storage
      }
    }
    setBase(storedBase);
    setH(nh);
    setC(nc);
    setA(na);
    // A custom tint has no CSS block to read from, so it inlines its own alpha; a named preset delegates.
    applyTint(nh, nc, storedBase === "custom" ? na : null, storedBase === "custom" ? null : (preset?.value ?? storedBase));
    /* No stored preference -> do NOT write inline, so the theme's own default (the --glass-opacity
       fallback in @utility glass) stays the single source of truth. Writing it unconditionally is what
       froze the crystal gloss twin earlier; same shape of bug, same fix. */
    const rawO = localStorage.getItem(OPACITY_KEY);
    const no = Number.parseFloat(rawO ?? "");
    const o = rawO !== null && Number.isFinite(no) ? no : GLASS_OPACITY_DEFAULT;
    setOpacity(o);
    if (rawO !== null && Number.isFinite(no)) document.documentElement.style.setProperty("--glass-opacity", String(o));
    else document.documentElement.style.removeProperty("--glass-opacity");
    if (localStorage.getItem(STAINED_KEY) === "1") {
      setStainedOn(true);
      document.documentElement.style.setProperty("--srf-stain", "var(--glass-stain)");
    }
    const nd = Number.parseFloat(localStorage.getItem(DIFFUSE_KEY) ?? "0");
    const df = Number.isFinite(nd) ? nd : 0;
    setDiffuse(df);
    if (df > 0) applyDiffuse(df);
    const storedOutline = localStorage.getItem(OUTLINE_KEY) === "1";
    setOutline(storedOutline);
    if (storedOutline) document.documentElement.dataset.glassOutline = "";
    const storedOutlineW = localStorage.getItem(OUTLINE_W_KEY) as OutlineWeight | null;
    if (storedOutlineW && OUTLINE_WEIGHTS[storedOutlineW]) {
      setOutlineW(storedOutlineW);
      document.documentElement.style.setProperty("--glass-outline-w", OUTLINE_WEIGHTS[storedOutlineW]);
    }
    try {
      const acc = JSON.parse(localStorage.getItem(ACCENT_KEY) ?? "null");
      if (acc && typeof acc === "object") {
        const on = acc.on === true;
        const ah = typeof acc.h === "number" ? acc.h : 280;
        const ac = typeof acc.c === "number" ? acc.c : 0.15;
        setAccentOn(on);
        setAccentH(ah);
        setAccentC(ac);
        applyAccent(on, ah, ac);
      }
    } catch {
      // ignore malformed storage
    }
  }, []);

  // Tint-body LIGHTNESS is PER-MODE: --glass-opaque-l is mode-aware in CSS (93 light / 33.4 dark), so a single
  // global override would clobber the other mode (dark opaque surfaces would render light). (Re-)apply the
  // current mode's stored L on mount + on every light/dark toggle; with no stored L for a mode, clear the
  // inline override so the CSS default wins. Fires the fg event so AutoForeground re-bands the opaque floor.
  React.useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      setLightness(restoreLightness());
      window.dispatchEvent(new Event(FG_EVENT));
    };
    apply();
    const obs = new MutationObserver(apply);
    obs.observe(root, {
      attributes: true,
      attributeFilter: [
        "class",
      ],
    });
    return () => obs.disconnect();
  }, []);

  const persist = (b: PresetValue, nh: number, nc: number, na: number) => {
    try {
      localStorage.setItem(ROOT_KEY, b);
      localStorage.setItem(
        CUSTOM_KEY,
        JSON.stringify({
          h: nh,
          c: nc,
          a: na,
        }),
      );
    } catch {
      // ignore storage failures
    }
  };

  /** Apply a preset. `as` is what the switcher records as the choice: the preset itself, or the day/night
   *  pair it stands in for, which keeps that pair's chip selected and re-applies on the next mode flip. */
  const choose = (p: (typeof PRESETS)[number], as: PresetValue = p.value) => {
    setBase(as);
    setH(p.h);
    setC(p.c);
    setA(p.a);
    /* Set data-glass-tint for EVERY named preset, not just the bespoke ones. Jewels used to apply as
       inline h/c/a with no attribute, which was fine while a preset was nothing BUT those three numbers.
       It stopped being fine once presets carried their own --glass-wash-l (each hue's chroma ceiling
       peaks at a different lightness): that rule lives behind [data-glass-tint="name"], so without the
       attribute the whole per-hue wash system was inert on this switcher while a static consumer using
       <html data-glass-tint="lapis"> got it. The inline vars still win over the block's own h/c/a, and
       check-theme's [tint-sync] asserts the two agree, so setting the attribute cannot diverge them. */
    applyTint(p.h, p.c, null, p.value);
    setLightness(restoreLightness());
    persist(as, p.h, p.c, p.a);
    // A preset click (not a drag) can change the CSS opaque floor (--glass-opaque-l: moonstone 94.5/84.9) and, for
    // frescoes, --glass-fg-h. Re-sync our lightness state from the DOM and let AutoForeground read the DOM once
    // (one reflow on a click is fine) so the tint is accurate and the NEXT drag's snapshot starts from truth.
    const cs = getComputedStyle(document.documentElement);
    const el = Number.parseFloat(cs.getPropertyValue("--glass-opaque-l"));
    if (Number.isFinite(el)) setLightness(el);
    /* Re-seed alpha from what CSS actually resolved for this mode, so a later drag into "custom" starts
       from the surface you can see rather than from the preset table's light-mode value. */
    const ea = Number.parseFloat(cs.getPropertyValue("--glass-tint-a"));
    if (Number.isFinite(ea)) setA(ea);
    window.dispatchEvent(new Event(FG_EVENT));
  };

  const choosePair = (id: PairId) => {
    const p = pairPreset(id);
    if (p) choose(p, id);
  };

  // A day/night pair swaps its preset when the page's mode flips. The lightness observer above may run
  // first, against the outgoing preset; choose() restores the incoming one's lightness itself.
  React.useEffect(() => {
    if (!PAIRS.some((p) => p.id === base)) return;
    const root = document.documentElement;
    const obs = new MutationObserver(() => {
      const p = pairPreset(base);
      if (p && root.dataset.glassTint !== p.value) choose(p, base);
    });
    obs.observe(root, {
      attributes: true,
      attributeFilter: [
        "class",
      ],
    });
    return () => obs.disconnect();
  }, [
    base,
  ]);

  // Dragging a slider keeps a bespoke base (the frescoes) — data-glass-tint stays —
  // but overrides the tint vars; for any other base it becomes a free "custom" color.
  const tweak = (nh: number, nc: number, na: number) => {
    setH(nh);
    setC(nc);
    setA(na);
    const tint = BESPOKE.has(base) ? base : null;
    const next: PresetValue = tint ?? "custom";
    setBase(next);
    applyTint(nh, nc, na, tint);
    persist(next, nh, nc, na);
    emitFg({
      h: nh,
      c: nc,
      a: na,
      base: next,
      l: lightness,
      accOn: accentOn,
      accH: accentH,
      accC: accentC,
    });
  };

  // Global glass solidity — writes --glass-opacity inline on <html> (the floor the glass utilities read),
  // orthogonal to the tint. Composes with every variant + data-glass material.
  // Site-wide stained-glass dye — every translucent surface re-dyes its backdrop to the theme hue
  // (references the engine's --glass-stain token; opaque stays inert). For A/B judging the optic.
  const changeStained = (on: boolean) => {
    setStainedOn(on);
    const root = document.documentElement;
    if (on) root.style.setProperty("--srf-stain", "var(--glass-stain)");
    else root.style.removeProperty("--srf-stain");
    try {
      localStorage.setItem(STAINED_KEY, on ? "1" : "0");
    } catch {
      // ignore storage failures
    }
  };

  // Site-wide diffuse floor — raises every material's blur token to at least this many px.
  const changeDiffuse = (f: number) => {
    setDiffuse(f);
    applyDiffuse(f);
    try {
      localStorage.setItem(DIFFUSE_KEY, String(f));
    } catch {
      // ignore storage failures
    }
  };

  const changeOpacity = (o: number) => {
    setOpacity(o);
    document.documentElement.style.setProperty("--glass-opacity", String(o));
    try {
      localStorage.setItem(OPACITY_KEY, String(o));
    } catch {
      // ignore storage failures
    }
  };

  // Optional accent OUTLINE on every glass surface, whatever its material: sets data-glass-outline on <html>,
  // which draws an edge in the theme accent around glass, frosted, crystal, chakra and opaque surfaces,
  // borderless ones included (styles.css). Applies site-wide.
  // Outline WEIGHT — page-wide width for every glass edge (the outline's, and the borders surfaces already
  // draw). hairline clears the var, so each material keeps its own hairline (0.5px under frosted).
  const changeOutlineW = (w: OutlineWeight) => {
    setOutlineW(w);
    const root = document.documentElement;
    const px = OUTLINE_WEIGHTS[w];
    if (px) root.style.setProperty("--glass-outline-w", px);
    else root.style.removeProperty("--glass-outline-w");
    try {
      localStorage.setItem(OUTLINE_W_KEY, w);
    } catch {
      // ignore storage failures
    }
  };

  const changeOutline = (on: boolean) => {
    setOutline(on);
    const root = document.documentElement;
    if (on) root.dataset.glassOutline = "";
    else delete root.dataset.glassOutline;
    try {
      localStorage.setItem(OUTLINE_KEY, on ? "1" : "0");
    } catch {
      // ignore storage failures
    }
  };

  // User accent (hue + vividness): persists {on,h,c} + applies via applyAccent — drives --glass-accent and, on
  // selenite + moonstone, the text foreground (AutoForeground re-bands on the sistine-fg event, APCA-safe).
  const changeAccent = (on: boolean, ah: number, ac: number) => {
    setAccentOn(on);
    setAccentH(ah);
    setAccentC(ac);
    applyAccent(on, ah, ac);
    emitFg({
      h,
      c,
      a,
      base,
      l: lightness,
      accOn: on,
      accH: ah,
      accC: ac,
    });
    try {
      localStorage.setItem(
        ACCENT_KEY,
        JSON.stringify({
          on,
          h: ah,
          c: ac,
        }),
      );
    } catch {
      // ignore storage failures
    }
  };

  // Tint-body LIGHTNESS (OKLCH L), PER MODE — writes --glass-opaque-l inline (the opaque floor + opacity fill
  // target + hue-crystal floor read it, and AF bands against it) and stores it under the CURRENT mode so the
  // other mode keeps its own L. LOW L + high Chroma = deep tints (e.g. deep purple).
  const changeLightness = (nl: number) => {
    const root = document.documentElement;
    const mode = root.classList.contains("dark") ? "dark" : "light";
    const map = readLmap();
    map[mode] = nl;
    setLightness(nl);
    root.style.setProperty("--glass-opaque-l", String(nl));
    try {
      localStorage.setItem(lightnessKey(), JSON.stringify(map));
    } catch {
      // ignore storage failures
    }
    emitFg({
      h,
      c,
      a,
      base,
      l: nl,
      accOn: accentOn,
      accH: accentH,
      accC: accentC,
    });
  };

  // Harmony origin for the accent swatches — same hue-less rule as applyTint/emitFg: selenite (chroma 0) and
  // moonstone anchor the wheel at 0°; every other tint harmonizes from the current tint hue.
  const harmonyOrigin = c === 0 || base === "moonstone" ? 0 : h;

  const triggerSwatch =
    (PAIRS.find((p) => p.id === base)?.swatch ?? null) ||
    (base === "sistine" || base === "hero"
      ? (PRESETS.find((p) => p.value === base)?.swatch ?? "oklch(90% 0.02 250)")
      : c < 0.005
        ? "oklch(90% 0.02 250)"
        : `oklch(80% ${Math.min(0.15, c * 2).toFixed(3)} ${h})`);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="icon" className="h-9 w-9" aria-label="Glass color" title="Glass color">
          <span
            className="size-4 rounded-full border border-[var(--glass-border)]"
            style={{
              background: paint(triggerSwatch),
            }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-4">
        <div className="font-medium text-sm">Glass color</div>

        <div className="grid grid-cols-4 gap-2">
          {/* Four per row: the 4 frescoes, then the neutrals (selenite, onyx, the day/night pair between
              them, moonstone), then the jewels around the hue wheel, so each sits between its neighbours. */}
          {[
            ...PRESETS.filter((p) => FRESCOES.has(p.value)),
            ...PRESETS.filter((p) => p.value === "selenite" || p.value === "onyx"),
          ].map((p) => chip(p.value, p.label, p.swatch, base === p.value, () => choose(p)))}
          {PAIRS.map((p) => chip(p.id, p.label, p.swatch, base === p.id, () => choosePair(p.id)))}
          {PRESETS.filter((p) => !FRESCOES.has(p.value) && p.value !== "selenite" && p.value !== "onyx")
            .sort((x, y) => (x.value === "moonstone" ? -1 : y.value === "moonstone" ? 1 : ((x.h + 30) % 360) - ((y.h + 30) % 360)))
            .map((p) => chip(p.value, p.label, p.swatch, base === p.value, () => choose(p)))}
        </div>

        <SliderRow label="Hue" value={`${Math.round(h)}°`}>
          <Slider
            value={[
              h,
            ]}
            min={0}
            max={360}
            step={1}
            onValueChange={(v) => tweak(v[0] ?? h, c, a)}
          />
        </SliderRow>
        <SliderRow label="Chroma" value={c.toFixed(3)}>
          <Slider
            value={[
              c,
            ]}
            min={0}
            max={0.2}
            step={0.005}
            onValueChange={(v) => tweak(h, v[0] ?? c, a)}
          />
        </SliderRow>
        <SliderRow label="Lightness" value={`${Math.round(lightness)}%`}>
          <Slider
            value={[
              lightness,
            ]}
            min={20}
            max={100}
            step={1}
            onValueChange={(v) => changeLightness(v[0] ?? lightness)}
          />
        </SliderRow>
        <SliderRow label="Opacity" value={opacity.toFixed(2)}>
          <Slider
            value={[
              opacity,
            ]}
            min={0}
            max={1}
            step={0.05}
            onValueChange={(v) => changeOpacity(v[0] ?? opacity)}
          />
        </SliderRow>
        <div className="flex items-center justify-between text-muted-foreground text-xs">
          <span>Stained</span>
          <button
            type="button"
            onClick={() => changeStained(!stainedOn)}
            className={cn(
              "rounded-md border px-2 py-0.5 font-medium transition-colors",
              stainedOn ? "border-foreground/40 bg-foreground/10 text-foreground" : "border-foreground/15 hover:text-foreground",
            )}
          >
            {stainedOn ? "dyed" : "off"}
          </button>
        </div>
        <SliderRow label="Diffuse" value={diffuse > 0 ? `${diffuse}px` : "off"}>
          <Slider
            value={[
              diffuse,
            ]}
            min={0}
            max={32}
            step={1}
            onValueChange={(v) => changeDiffuse(v[0] ?? diffuse)}
          />
        </SliderRow>
        <div className="flex items-center justify-between text-muted-foreground text-xs">
          <span>Outline</span>
          <button
            type="button"
            onClick={() => changeOutline(!outline)}
            className={cn(
              "rounded-md border px-2 py-0.5 font-medium transition-colors",
              outline ? "border-foreground/40 bg-foreground/10 text-foreground" : "border-foreground/15 hover:text-foreground",
            )}
          >
            {outline ? "accent" : "off"}
          </button>
        </div>
        <div className="flex items-center justify-between text-muted-foreground text-xs">
          <span>Outline weight</span>
          <div className="flex gap-1">
            {(Object.keys(OUTLINE_WEIGHTS) as OutlineWeight[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => changeOutlineW(w)}
                className={cn(
                  "rounded-md border px-2 py-0.5 font-medium transition-colors",
                  outlineW === w ? "border-foreground/40 bg-foreground/10 text-foreground" : "border-foreground/15 hover:text-foreground",
                )}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 border-[var(--glass-border)] border-t pt-3">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span className="flex items-center gap-1.5">
              Accent
              {accentOn && (
                <span
                  className="size-3 rounded-full border border-[var(--glass-border)]"
                  style={{
                    background: `oklch(0.6 ${accentC} ${accentH})`,
                  }}
                />
              )}
            </span>
            <button
              type="button"
              onClick={() => changeAccent(!accentOn, accentH, accentC)}
              className={cn(
                "rounded-md border px-2 py-0.5 font-medium transition-colors",
                accentOn ? "border-foreground/40 bg-foreground/10 text-foreground" : "border-foreground/15 hover:text-foreground",
              )}
            >
              {accentOn ? "on" : "off"}
            </button>
          </div>
          {/* Harmony picker: pick a style, then click a swatch to APPLY that hue as the accent — same
              changeAccent path as the Accent-hue slider (apply + persist + emitFg), forcing the accent on. */}
          <div className="flex flex-wrap gap-1 text-muted-foreground text-xs">
            {(Object.keys(HARMONIES) as Harmony[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setHarmony(k)}
                className={cn(
                  "rounded-md border px-2 py-0.5 font-medium transition-colors",
                  harmony === k ? "border-foreground/40 bg-foreground/10 text-foreground" : "border-foreground/15 hover:text-foreground",
                )}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {HARMONIES[harmony].map((off) => {
              const hue = (((harmonyOrigin + off) % 360) + 360) % 360;
              return (
                <button
                  key={off}
                  type="button"
                  onClick={() => changeAccent(true, hue, accentC)}
                  title={`${Math.round(hue)}°`}
                  aria-label={`Set accent hue ${Math.round(hue)}°`}
                  className={cn(
                    "size-6 rounded-full border border-[var(--glass-border)] transition-transform active:scale-[0.96]",
                    accentOn && accentH === hue ? "ring-2 ring-foreground/60" : "hover:scale-110",
                  )}
                  style={{
                    background: `oklch(0.62 ${Math.max(accentC, 0.12)} ${hue})`,
                  }}
                />
              );
            })}
          </div>
          {accentOn && (
            <>
              <SliderRow label="Accent hue" value={`${Math.round(accentH)}°`}>
                <Slider
                  value={[
                    accentH,
                  ]}
                  min={0}
                  max={360}
                  step={1}
                  onValueChange={(v) => changeAccent(true, v[0] ?? accentH, accentC)}
                />
              </SliderRow>
              <SliderRow label="Vividness" value={accentC.toFixed(3)}>
                <Slider
                  value={[
                    accentC,
                  ]}
                  min={0}
                  max={0.2}
                  step={0.005}
                  onValueChange={(v) => changeAccent(true, accentH, v[0] ?? accentC)}
                />
              </SliderRow>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function SliderRow({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-muted-foreground text-xs">
        <span>{label}</span>
        <span className="font-mono tabular-nums">{value}</span>
      </div>
      {children}
    </div>
  );
}
