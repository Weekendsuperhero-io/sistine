/**
 * A checkbox reads at a glance, ticked or not.
 *
 * As glass, a ticked box was the same see-through glass as the card under it with a thin mark in
 * `--primary-foreground` over it: measured in HERO's real Chromium on all 24 themes, the box stood off the
 * surface by as little as 1.0:1 and the mark off the box by 1.25:1 (WCAG 1.4.11 asks 3:1 of a graphic that
 * shows a state), and an empty box's near-white glass edge by 1.05:1. And `rounded-sm` is 16px under the
 * theme's 1.25rem radius, so the 16px box was a circle, a radio's shape. Now an empty box is edged in the
 * page's ink at 0.8 (`borderColor: "ink"`, its own default alpha: the theme's 0.55 left it at 2.4:1 on a lit
 * row at night), its corners are 4px, and a ticked box is solid `--primary` under a bold mark in
 * `--primary-foreground`, the pair the theme measures. This pins the markup; HERO's checkboxContrast suite
 * measures the pixels.
 */
import { Check } from "@phosphor-icons/react";
import { cleanup as cleanupDom, render } from "@testing-library/react";
import type React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Checkbox } from "@/components/ui/checkbox";

afterEach(() => cleanupDom());

const box = (ui: React.ReactElement) => {
  const { container } = render(ui);
  const element = container.querySelector<HTMLElement>('[data-slot="checkbox"]');
  if (!element) throw new Error("no checkbox");
  return element;
};

const classes = (element: Element) => element.getAttribute("class")?.split(" ") ?? [];

describe("a glass checkbox", () => {
  it("is edged in the page's ink, with square corners", () => {
    const list = classes(box(<Checkbox />));
    expect(list).toEqual(
      expect.arrayContaining([
        "glass",
        "glass-border",
        "glass-border-ink",
        "[--glass-border-ink-default-a:0.8]",
        "rounded-[4px]",
      ]),
    );
    expect(list).not.toContain("rounded-sm");
    // Its own DEFAULT, not the consumer's override: a page's `--glass-border-ink-a` still wins.
    expect(list.some((name) => name.startsWith("[--glass-border-ink-a:"))).toBe(false);
  });

  it("is solid primary when ticked, not glass", () => {
    const list = classes(box(<Checkbox checked />));
    expect(list).toEqual(
      expect.arrayContaining([
        "data-[state=checked]:bg-none",
        "data-[state=checked]:bg-primary",
        "data-[state=checked]:border-primary",
        "data-[state=checked]:text-primary-foreground",
      ]),
    );
    expect(list).not.toContain("data-[state=checked]:glass");
  });

  it("draws a bold mark that fits inside its edge", () => {
    const element = box(<Checkbox checked />);
    const mark = element.querySelector('[data-slot="checkbox-indicator"] svg');
    expect(mark?.getAttribute("class")).toContain("size-3");
    // Phosphor draws each weight as its own path, so the bold Check's path names the weight.
    const path = (ui: React.ReactElement) => render(ui).container.querySelector("path")?.getAttribute("d");
    expect(mark?.querySelector("path")?.getAttribute("d")).toBe(path(<Check weight="bold" />));
    expect(path(<Check weight="bold" />)).not.toBe(path(<Check />));
  });

  it("keeps the glass edge when an instance asks for it", () => {
    expect(classes(box(<Checkbox borderColor="glass" />))).not.toContain("glass-border-ink");
  });
});

describe("the default checkbox", () => {
  it("is no glass, edged and ticked in primary", () => {
    const list = classes(box(<Checkbox variant="default" checked />));
    expect(list).not.toContain("glass");
    expect(list).toEqual(
      expect.arrayContaining([
        "border-primary",
        "data-[state=checked]:bg-primary",
        "rounded-[4px]",
      ]),
    );
  });
});
