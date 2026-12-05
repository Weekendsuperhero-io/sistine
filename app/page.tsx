"use client";

import {
  ArrowRight,
  Robot as Bot,
  Check,
  Copy,
  CreditCard,
  CurrencyDollar as DollarSign,
  Stack as Layers,
  Lock,
  EnvelopeSimple as Mail,
  Palette,
  PaperPlaneTilt as Send,
  Gear as Settings,
  Sparkle as Sparkles,
  TrendUp as TrendingUp,
  User,
  Lightning as Zap,
} from "@phosphor-icons/react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { MATERIALS } from "@/lib/material";
import { getUiComponents } from "@/lib/registry";
import { cn } from "@/lib/utils";

/* The page's material copy is written from MATERIALS (the section's heading, names and tabs, and the
   features card): written out by hand, it said "Five distinct materials" and "5 Materials" and left
   Lustre out after Lustre shipped. The component count is the same list the components page shows:
   registry items whose source lives in components/ui/. */
const COMPONENT_COUNT = getUiComponents().length;
const COUNT_WORDS = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
];
const materialLabel = (m: string) => m.charAt(0).toUpperCase() + m.slice(1);
const MATERIAL_NAMES = new Intl.ListFormat("en", {
  type: "conjunction",
}).format(MATERIALS.map(materialLabel));

/** The material system's composable surfaces, sheerest → most solid — the showcase cards below swap
 *  between them: bare structural glass, + the border axis, + the veil floor, and the opaque material. */
/* The hero's install line. Declared once because the box RENDERS it and the copy button WRITES it, and
   those two used to be different strings — the visible one namespaced, the copied one a dead URL. */
const INSTALL_COMMAND = "bunx shadcn@latest add @sistine/button";

const SURFACES = [
  {
    value: "glass",
    label: "Glass",
    className: "glass",
    material: undefined,
  },
  {
    value: "border",
    label: "Border",
    className: "glass glass-border",
    material: undefined,
  },
  {
    value: "veil",
    label: "Veil",
    className: "glass glass-border glass-veil",
    material: undefined,
  },
  {
    value: "lucite",
    label: "Lucite",
    className: "glass glass-border",
    material: "lucite",
  },
] as const;

export default function Home() {
  const { copied: copiedText, copy } = useCopyToClipboard();
  const copied = copiedText === INSTALL_COMMAND;
  const [surface, setSurface] = React.useState<(typeof SURFACES)[number]["value"]>("glass");
  const [solidAlpha, setSolidAlpha] = React.useState(0.5);
  const activeSurface = SURFACES.find((s) => s.value === surface) ?? SURFACES[0];

  // glass-veil composes var(--glass-solid-a) at the ELEMENT, so the slider could scope it anywhere;
  // <html> keeps the one dial driving every veiled card below. Reset when not on Veil.
  React.useEffect(() => {
    const root = document.documentElement;
    if (surface === "veil") root.style.setProperty("--glass-solid-a", String(solidAlpha));
    else root.style.removeProperty("--glass-solid-a");
    return () => {
      root.style.removeProperty("--glass-solid-a");
    };
  }, [
    surface,
    solidAlpha,
  ]);

  const handleCopy = () => copy(INSTALL_COMMAND);

  return (
    <div className="min-h-screen transition-colors duration-300 relative">
      <div className="relative z-10">
        {/* ───────────────────── Hero ─────────────────────
            The first screen is the backdrop. The horizon scenes put their subject on the skyline
            (shipit sets the waterline at 65vh, the sun on the horizon), so a display headline here
            covers the picture. The slogan is a caption in the open sky, and the section is a full
            screen tall so the pitch below it starts after the subject, header included. */}
        <section className="container mx-auto min-h-svh px-4 pt-6">
          {/* Middle dot (U+00B7), not a full stop: it sits on the midline between the words. */}
          <h1 className="font-display text-2xl font-bold tracking-[0.22em] text-foreground sm:text-3xl">HUE · OPACITY · REACT</h1>
          <p className="mt-3 font-display text-sm font-bold text-muted-foreground sm:text-base">{COMPONENT_COUNT} components</p>
        </section>

        {/* ───────────────── Component Showcase ───────────────── */}
        <section className="container mx-auto px-4 pb-32">
          <div className="mx-auto mb-16 flex max-w-xl flex-col items-center gap-5 text-center">
            {/* Over the bare scene, not a surface: it keeps the blur and the shadow a Badge leaves off by default. */}
            <Badge blur flat={false} className="px-4 py-1.5 text-sm">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {COMPONENT_COUNT} components
            </Badge>
            <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Drop-in replacements for shadcn/ui. Light diffused through sheer glass, cut crystal, solid lucite, and gemstone tints from a single hue.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" effect="glow">
                <Link href="/docs/getting-started">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" effect="lift">
                <Link href="/components">Browse Components</Link>
              </Button>
            </div>
            <button
              type="button"
              aria-label={copied ? "Install command copied" : "Copy install command"}
              className="glass flex w-full max-w-xl cursor-pointer items-center justify-between gap-3 rounded-xl px-5 py-3 font-mono text-sm transition active:scale-[0.98]"
              onClick={handleCopy}
            >
              <code className="truncate text-foreground/70 select-all">{INSTALL_COMMAND}</code>
              {copied ? (
                <Check className="h-4 w-4 shrink-0 text-green-500" />
              ) : (
                <Copy className="h-4 w-4 shrink-0 text-muted-foreground transition-colors hover:text-foreground" />
              )}
            </button>
          </div>
          <div className="mx-auto mb-16 max-w-3xl text-center">
            <h2 className="mb-3 text-2xl font-semibold text-foreground md:text-3xl">Components that speak for themselves</h2>
            <p className="mx-auto max-w-lg text-muted-foreground">Real UI patterns, each one able to wear any of the six materials.</p>
          </div>

          {/* Surface switcher — swaps the material-system axes on every card below. */}
          <div className="max-w-3xl mx-auto mb-10">
            <Tabs value={surface} onValueChange={(v) => setSurface(v as (typeof SURFACES)[number]["value"])}>
              <TabsList className="w-full grid grid-cols-4">
                {SURFACES.map((s) => (
                  <TabsTrigger key={s.value} value={s.value}>
                    {s.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {surface === "veil" && (
              <div className="mx-auto mt-4 flex max-w-xs items-center gap-3">
                <span className="whitespace-nowrap text-muted-foreground text-xs">opacity</span>
                <Slider
                  value={[
                    solidAlpha,
                  ]}
                  min={0.25}
                  max={0.75}
                  step={0.05}
                  onValueChange={(v) => setSolidAlpha(v[0] ?? 0.5)}
                  aria-label="glass-solid floor opacity"
                />
                <span className="w-9 text-right text-muted-foreground text-xs tabular-nums">{Math.round(solidAlpha * 100)}%</span>
              </div>
            )}
          </div>

          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Settings */}
            <div
              data-material={activeSurface.material}
              className={cn("flex flex-col gap-6 rounded-xl py-6 text-foreground", activeSurface.className)}
            >
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Settings
                </CardTitle>
                <CardDescription>Appearance preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Dark Mode</Label>
                    <p className="text-xs text-muted-foreground">Use dark theme</p>
                  </div>
                  <Switch />
                </div>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-sm">Volume</Label>
                  <Slider
                    defaultValue={[
                      65,
                    ]}
                    max={100}
                    step={1}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Notifications</Label>
                    <p className="text-xs text-muted-foreground">Push alerts</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </div>

            {/* Chat */}
            <div
              data-material={activeSurface.material}
              className={cn("flex flex-col gap-6 rounded-xl py-6 text-foreground", activeSurface.className)}
            >
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Bot className="h-4 w-4" />
                  AI Chat
                </CardTitle>
                <CardDescription>Conversational interface</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs">
                        <Bot className="h-3.5 w-3.5" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="glass rounded-lg px-3 py-2">
                      <p className="text-sm">How can I help you today?</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 justify-end">
                    <div className="glass rounded-lg px-3 py-2 max-w-[80%]">
                      <p className="text-sm">Show me the glass variants.</p>
                    </div>
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="text-xs">U</AvatarFallback>
                    </Avatar>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Input placeholder="Type a message..." className="flex-1 min-w-0" />
                  <Button size="icon" effect="glow" className="shrink-0">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </div>

            {/* Profile */}
            <div
              data-material={activeSurface.material}
              className={cn("flex flex-col gap-6 rounded-xl py-6 text-foreground", activeSurface.className)}
            >
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Profile
                </CardTitle>
                <CardDescription>User information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>HE</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-semibold text-sm text-foreground">Agent Muse</div>
                    <div className="text-xs text-muted-foreground">Developer</div>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <Badge className="bg-green-500/20 text-green-600 dark:text-green-400">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Role</span>
                    <span className="font-medium text-foreground">Admin</span>
                  </div>
                </div>
                <Button variant="outline" className="w-full" size="sm">
                  View Profile
                </Button>
              </CardContent>
            </div>

            {/* Metrics */}
            <div
              data-material={activeSurface.material}
              className={cn("flex flex-col gap-6 rounded-xl py-6 text-foreground", activeSurface.className)}
            >
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Metrics
                </CardTitle>
                <CardDescription>Key performance data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="glass rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground">Revenue</span>
                    <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <div className="text-2xl font-bold text-foreground">$45,231</div>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-500" />
                    +20.1% from last month
                  </p>
                </div>
                <div className="glass rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground">Users</span>
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <div className="text-2xl font-bold text-foreground">2,350</div>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-500" />
                    +12.5% from last month
                  </p>
                </div>
              </CardContent>
            </div>

            {/* Payment */}
            <div
              data-material={activeSurface.material}
              className={cn("flex flex-col gap-6 rounded-xl py-6 text-foreground", activeSurface.className)}
            >
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Payment
                </CardTitle>
                <CardDescription>Saved payment method</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="glass rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <CreditCard className="h-5 w-5 text-muted-foreground" />
                    <Badge>Primary</Badge>
                  </div>
                  <p className="text-sm font-mono tracking-wider text-foreground">**** **** **** 4242</p>
                  <p className="text-xs text-muted-foreground mt-1">Expires 12/27</p>
                </div>
                <Button variant="outline" className="w-full" size="sm">
                  <CreditCard className="mr-2 h-4 w-4" />
                  Add New Card
                </Button>
              </CardContent>
            </div>

            {/* Sign In */}
            <div
              data-material={activeSurface.material}
              className={cn("flex flex-col gap-6 rounded-xl py-6 text-foreground", activeSurface.className)}
            >
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Sign In
                </CardTitle>
                <CardDescription>Authentication form</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input placeholder="Email address" icon={<Mail className="h-4 w-4 text-muted-foreground" />} />
                <Input type="password" placeholder="Password" icon={<Lock className="h-4 w-4 text-muted-foreground" />} />
                <Button className="w-full" effect="glow">
                  Sign In
                </Button>
              </CardContent>
            </div>
          </div>
        </section>

        {/* ───────────────── Variants ───────────────── */}
        <section className="container mx-auto px-4 pb-32">
          <div className="max-w-3xl mx-auto text-center mb-14">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground mb-3">
              {COUNT_WORDS[MATERIALS.length] ?? MATERIALS.length} distinct materials
            </h2>
            <p className="text-muted-foreground">Every component composes the {MATERIAL_NAMES} materials.</p>
          </div>

          <div className="max-w-3xl mx-auto">
            <Tabs defaultValue="glass">
              <TabsList
                className="mb-6 w-full grid"
                style={{
                  gridTemplateColumns: `repeat(${MATERIALS.length}, minmax(0, 1fr))`,
                }}
              >
                {MATERIALS.map((m) => (
                  <TabsTrigger key={m} value={m}>
                    {materialLabel(m)}
                  </TabsTrigger>
                ))}
              </TabsList>

              {MATERIALS.map((v) => (
                <TabsContent key={v} value={v}>
                  <Card material={v} border sheen={v === "crystal"}>
                    <CardHeader>
                      <CardTitle className="capitalize">{v} Material</CardTitle>
                      <CardDescription>
                        {v === "crystal"
                          ? "Crystal ships clear: this card opts into the sheen axis for the highlight + shimmer."
                          : `See how every primitive adapts to the ${v} material.`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <Badge material={v}>Badge</Badge>
                        <Badge material={v}>Status</Badge>
                        <Badge material={v}>Tag</Badge>
                      </div>
                      <Input material={v} placeholder={`${v} input...`} />
                      <div className="flex gap-3">
                        <Button material={v} border effect="glow" className="flex-1">
                          Primary
                        </Button>
                        <Button variant="outline" className="flex-1">
                          Secondary
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </section>

        {/* ───────────────── Interactive ───────────────── */}
        <section className="container mx-auto px-4 pb-32">
          <div className="max-w-3xl mx-auto text-center mb-14">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground mb-3">Try it live</h2>
            <p className="text-muted-foreground">Click to see the materials in action.</p>
          </div>

          <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
            <Dialog>
              <DialogTrigger asChild>
                <button className="glass rounded-lg py-6 px-4 text-center transition-transform hover:scale-[1.02] active:scale-[0.98]">
                  <div className="font-semibold text-foreground">Open Dialog</div>
                  <div className="text-xs text-muted-foreground mt-1">Glass modal overlay</div>
                </button>
              </DialogTrigger>
              <DialogContent material="frosted" className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Glass Dialog</DialogTitle>
                  <DialogDescription>A frosted glass modal with form controls inside.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Input placeholder="Your name" />
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Pick an option" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="a">Option A</SelectItem>
                      <SelectItem value="b">Option B</SelectItem>
                      <SelectItem value="c">Option C</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline">Cancel</Button>
                    <Button effect="glow">Confirm</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <button
              className="glass rounded-lg py-6 px-4 text-center transition-transform hover:scale-[1.02] active:scale-[0.98]"
              onClick={() =>
                toast.success("Success!", {
                  description: "This is a glass toast notification.",
                })
              }
            >
              <div className="font-semibold text-foreground">Show Toast</div>
              <div className="text-xs text-muted-foreground mt-1">Success notification</div>
            </button>

            <button
              className="glass rounded-lg py-6 px-4 text-center transition-transform hover:scale-[1.02] active:scale-[0.98]"
              onClick={() =>
                toast("New update available", {
                  description: "Sistine v2.0 includes 10 new components.",
                  action: {
                    label: "View",
                    onClick: () => window.open("/docs/getting-started", "_blank"),
                  },
                })
              }
            >
              <div className="font-semibold text-foreground">Action Toast</div>
              <div className="text-xs text-muted-foreground mt-1">Toast with button</div>
            </button>
          </div>
        </section>

        {/* ───────────────── Features ───────────────── */}
        <section className="container mx-auto px-4 pb-32">
          <div className="max-w-3xl mx-auto text-center mb-14">
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground mb-3">Why these materials?</h2>
            <p className="text-muted-foreground">Everything you need to ship polished interfaces.</p>
          </div>

          <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Zap,
                title: `${COMPONENT_COUNT} Components`,
                desc: "Buttons, cards, dialogs, selects, tabs, and more, each ready for every material.",
              },
              {
                icon: Palette,
                title: `${MATERIALS.length} Materials`,
                desc: `${MATERIAL_NAMES}. Each component adapts to every material automatically.`,
              },
              {
                icon: Layers,
                title: "Fully Customizable",
                desc: "Tweak blur, transparency, color, and glow per component via simple props or CSS variables.",
              },
              {
                icon: Sparkles,
                title: "Accessible",
                desc: "Built on Radix UI primitives with full keyboard navigation and screen reader support.",
              },
            ].map((f) => (
              <div key={f.title} className="glass rounded-xl p-6 text-center">
                <div className="glass w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <f.icon className="h-6 w-6 text-foreground" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ───────────────── CTA ───────────────── */}
        <section className="container mx-auto px-4 pb-32">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Start building today.</h2>
            <p className="text-muted-foreground mb-10 max-w-md mx-auto">
              Install a single component or the full library. Works with any Next.js + shadcn/ui project.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <Button asChild size="lg" effect="glow">
                <Link href="/docs/getting-started">
                  Read the Docs
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" effect="lift">
                <Link href="/components">Browse Components</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
