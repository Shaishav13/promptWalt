import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Database,
  FolderKanban,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  Lock,
  Search,
  Share2,
  ShieldCheck,
  Terminal,
} from 'lucide-react'

const features = [
  {
    icon: FolderKanban,
    tag: 'TAXONOMY',
    title: 'Structured Collections',
    description:
      'Organize prompts by workspace, AI model, and custom color-coded collections instead of burying them in scattered notes.',
    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    icon: Search,
    tag: 'RETRIEVAL',
    title: 'Sub-Second Search',
    description:
      'Query across titles, prompt bodies, tags, and models simultaneously to pull up the exact instruction you wrote months ago.',
    accent: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    icon: History,
    tag: 'ITERATION',
    title: 'Automatic Versioning',
    description:
      'Every revision saves a clean snapshot automatically. Compare edits over time and restore earlier drafts without friction.',
    accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    icon: Share2,
    tag: 'ACCESS CONTROL',
    title: 'Revocable Public Links',
    description:
      'Share read-only prompt links with live view tracking, optionally strip output images, or revoke access immediately.',
    accent: 'text-teal-600 dark:text-teal-400 bg-teal-500/10 border-teal-500/20',
  },
  {
    icon: ImageIcon,
    tag: 'MULTIMODAL',
    title: 'Visual Output Pairing',
    description:
      'Attach generated renders directly alongside Midjourney, Flux, or DALL-E prompts so results stay bound to exact parameters.',
    accent: 'text-zinc-700 dark:text-zinc-300 bg-zinc-500/10 border-zinc-500/20',
  },
  {
    icon: Database,
    tag: 'PORTABILITY',
    title: 'Local History Import',
    description:
      'Parse your ChatGPT conversations export 100% locally in the browser and selectively archive your highest-value prompts.',
    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
]

const workflowSteps = [
  {
    step: '01',
    icon: Terminal,
    title: 'Capture once',
    description: 'Store system prompts, few-shot examples, target model, and reference renders in a structured vault.',
  },
  {
    step: '02',
    icon: Layers,
    title: 'Refine with history',
    description: 'Iterate fearlessly. Every change keeps a timestamped version history and tracks reuse counts.',
  },
  {
    step: '03',
    icon: Globe,
    title: 'Keep private or publish',
    description: 'Everything stays locked to your account by default, with one-click sharing or publishing to Explore.',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#fafaf9] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 font-sans selection:bg-zinc-900 selection:text-white dark:selection:bg-white dark:selection:text-zinc-900 overflow-x-hidden">
      {/* Subtle architectural background grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(to_right,rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.03)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,#000_60%,transparent_100%)]"
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-50 border-b border-zinc-200/80 dark:border-white/[0.08] bg-[#fafaf9]/85 dark:bg-[#09090b]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Image src="/logo.png" alt="PromptWalt" width={28} height={28} className="rounded-md border border-zinc-200/80 dark:border-white/10" />
            <span className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
              PromptWalt
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            <a href="#features" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Workflow
            </a>
            <Link href="/explore" className="hover:text-zinc-900 dark:hover:text-white transition-colors inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Explore</span>
            </Link>
            <Link href="/faq" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              FAQ
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/explore"
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-white/5 transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Explore</span>
            </Link>
            <ThemeToggle />
            <Link href="/login" className="hidden xs:inline-block sm:inline-block">
              <Button variant="ghost" size="sm" className="rounded-lg text-xs sm:text-sm h-8 sm:h-9 px-2.5 sm:px-3 text-zinc-700 dark:text-zinc-300">
                Log in
              </Button>
            </Link>
            <Link href="/login?mode=signup">
              <Button
                size="sm"
                className="rounded-lg text-xs sm:text-sm h-8 sm:h-9 px-3 sm:px-4 bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 shadow-sm font-medium"
              >
                Start Free
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-14 pb-12 sm:pt-24 sm:pb-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-white/10 shadow-xs text-[11px] sm:text-xs font-mono uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-6 sm:mb-8">
            <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>Private-first prompt architecture</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-[64px] font-bold tracking-[-0.035em] leading-[1.08] text-zinc-950 dark:text-white mb-5 sm:mb-6">
            Your prompt library,
            <br className="hidden sm:inline" />{' '}
            <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
              engineered for clarity.
            </span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed font-normal">
            Stop digging through chat transcripts and scattered docs. PromptWalt gives engineers, designers, and researchers one fast, versioned vault for every model.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-10 sm:mb-12">
            <Link href="/login?mode=signup" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full sm:w-auto h-11 sm:h-12 px-6 sm:px-7 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-sm sm:text-base font-medium shadow-sm transition-all gap-2"
              >
                <span>Create Free Vault</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/explore" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-11 sm:h-12 px-6 sm:px-7 rounded-xl border-zinc-300 dark:border-white/15 bg-white dark:bg-zinc-900/60 hover:bg-zinc-100 dark:hover:bg-white/5 text-sm sm:text-base font-medium gap-2"
              >
                <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Browse Community Library</span>
              </Button>
            </Link>
          </div>

          {/* Understated capability bar */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Row-level encrypted storage
            </span>
            <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">|</span>
            <span className="inline-flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              Automatic edit history
            </span>
            <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">|</span>
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              Model-agnostic organization
            </span>
          </div>
        </div>
      </section>

      {/* Product Showcase Frame */}
      <section className="px-4 sm:px-6 pb-20 sm:pb-28">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-zinc-950 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_70px_-15px_rgba(0,0,0,0.65)] overflow-hidden">
            {/* Precision Window Chrome */}
            <div className="h-10 sm:h-11 border-b border-zinc-200/80 dark:border-white/[0.07] bg-zinc-50/90 dark:bg-zinc-900/70 px-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              </div>
              <div className="px-3 py-1 rounded-md bg-white dark:bg-zinc-950 border border-zinc-200/80 dark:border-white/10 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate max-w-[200px] sm:max-w-none">
                app.promptwalt.com / workspace
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Synced</span>
              </div>
            </div>

            <div className="relative bg-zinc-100 dark:bg-zinc-950">
              <Image
                src="/screenshot.png"
                alt="PromptWalt Workspace Interface"
                width={2400}
                height={1600}
                className="w-full h-auto block"
                priority
                unoptimized
              />
            </div>

            {/* Bottom Architectural Spec Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200/80 dark:divide-white/[0.07] border-t border-zinc-200/80 dark:border-white/[0.07] bg-zinc-50/60 dark:bg-zinc-900/40">
              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Default State</p>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">Private &amp; Isolated</p>
                </div>
                <Lock className="w-4 h-4 text-zinc-400 shrink-0" />
              </div>
              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Compatibility</p>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">ChatGPT, Claude, Gemini, Midjourney</p>
                </div>
                <Layers className="w-4 h-4 text-zinc-400 shrink-0" />
              </div>
              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Link Governance</p>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">Instant Revocation &amp; View Metrics</p>
                </div>
                <ShieldCheck className="w-4 h-4 text-zinc-400 shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 border-t border-zinc-200/80 dark:border-white/[0.07] bg-white dark:bg-[#0c0c0f]">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12 sm:mb-16">
            <p className="text-xs font-mono uppercase tracking-widest text-zinc-400 mb-3">
              Capabilities
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white mb-4">
              Built like a developer tool. Refined for daily writing.
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Every control is designed to keep you focused on prompt craft—without clutter, heavy bloat, or vendor lock-in.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="group p-6 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-[#fafaf9]/60 dark:bg-zinc-900/40 hover:bg-white dark:hover:bg-zinc-900/80 hover:border-zinc-300 dark:hover:border-white/15 transition-all"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${feature.accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono tracking-widest text-zinc-400">
                      {feature.tag}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-zinc-950 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-16 sm:py-24 px-4 sm:px-6 border-t border-zinc-200/80 dark:border-white/[0.07]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-14">
            <div className="max-w-xl">
              <p className="text-xs font-mono uppercase tracking-widest text-zinc-400 mb-3">
                Workflow
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white">
                From raw experiment to reusable asset.
              </h2>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors shrink-0"
            >
              <span>Inspect public community prompts</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {workflowSteps.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.step}
                  className="p-6 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white dark:bg-zinc-900/50 flex flex-col justify-between gap-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-zinc-400">
                      STEP {item.step}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-zinc-950 dark:text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Bottom Editorial CTA */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 border-t border-zinc-200/80 dark:border-white/[0.07] bg-white dark:bg-[#0c0c0f]">
        <div className="max-w-5xl mx-auto rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-white/10 bg-zinc-950 dark:bg-zinc-900 text-white p-8 sm:p-12 md:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-xs font-mono uppercase tracking-widest text-zinc-400 mb-3">
              Ready when you are
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-3">
              Build a prompt library worth keeping.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Create your private workspace in seconds, import past ChatGPT prompts locally, or explore templates shared by the community.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
            <Link href="/login?mode=signup" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full sm:w-auto h-11 px-6 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 font-medium gap-2"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-11 px-6 rounded-xl border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white font-medium"
              >
                Log in
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-white/[0.07] py-10 px-4 sm:px-6 bg-[#fafaf9] dark:bg-[#09090b]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <Image src="/logo.png" alt="PromptWalt" width={22} height={22} className="rounded-md opacity-85" />
            <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">PromptWalt</span>
            <span className="text-xs text-zinc-400 hidden sm:inline">•</span>
            <span className="text-xs text-zinc-500 hidden sm:inline">Private by default</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            <Link href="/explore" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Explore
            </Link>
            <Link href="/faq" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              FAQ
            </Link>
            <Link href="/privacy-policy" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
