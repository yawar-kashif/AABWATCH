import { Suspense, lazy, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  MapPin,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { ASSET_IMAGES } from '../config/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useIncidents } from '../context/IncidentContext.jsx';
import { calculateCityCrisisIndex } from '../utils/scoring.js';
import PublicNavbar from '../components/layout/PublicNavbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import DemoBanner from '../components/common/DemoBanner.jsx';
import KarachiMap from '../components/map/KarachiMap.jsx';
import SmoothScrollProvider from '../components/motion/SmoothScrollProvider.jsx';
import AuroraBackground from '../components/reactbits/AuroraBackground.jsx';
import SplitText from '../components/reactbits/SplitText.jsx';
import BlurText from '../components/reactbits/BlurText.jsx';
import ShinyText from '../components/reactbits/ShinyText.jsx';
import SpotlightCard from '../components/reactbits/SpotlightCard.jsx';
import MagnetButton from '../components/reactbits/MagnetButton.jsx';
import CountUp from '../components/reactbits/CountUp.jsx';
import ScrollProgress from '../components/reactbits/ScrollProgress.jsx';
import { AiOrbFallback, WaterSphereFallback } from '../components/three/SceneFallback.jsx';
import { usePrefersReducedMotion } from '../components/three/webglUtils.js';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Lazy-load heavy Three.js scenes so student laptops load fast
const WaterSphereHero = lazy(() => import('../components/three/WaterSphereHero.jsx'));
const WaterNetworkScene = lazy(() => import('../components/three/WaterNetworkScene.jsx'));
const AiOrb3D = lazy(() => import('../components/three/AiOrb3D.jsx'));

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Capture and Pinpoint',
    description:
      'Submit a clear description, photo, and street-level coordinates using browser GPS or interactive Karachi map selection.',
  },
  {
    number: '02',
    title: 'Analyze and Check Duplicates',
    description:
      'Before submission, Gemini AI suggests category, severity, and safety advice while proximity matching alerts you to similar open reports.',
  },
  {
    number: '03',
    title: 'Prioritize and Verify',
    description:
      'An explainable 0–100 Water Crisis Intelligence Score helps administrators review critical clusters first and verify valid reports.',
  },
  {
    number: '04',
    title: 'Track to Resolution',
    description:
      'Follow every timestamped transition from Reported to Verified, Assigned, In Progress, and Resolved with live notifications.',
  },
];

export default function LandingPage() {
  const { incidents } = useIncidents();
  const { isDemoMode } = useAuth();
  const pageRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  const stats = useMemo(() => {
    const active = incidents.filter((i) => i.status !== 'Resolved' && i.status !== 'Rejected');
    const critical = active.filter((i) => i.severity === 'Critical');
    const resolved = incidents.filter((i) => i.status === 'Resolved');
    const crisisIndex = calculateCityCrisisIndex(incidents);
    return {
      total: incidents.length,
      active: active.length,
      critical: critical.length,
      resolved: resolved.length,
      crisisIndex,
    };
  }, [incidents]);

  const dataSourceLabel = isDemoMode ? 'Sample demo records' : 'Live Supabase records';

  useGSAP(
    () => {
      if (reduced || !pageRef.current) return;

      // Staggered CTA entrance
      gsap.fromTo(
        '.aab-hero-cta',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          delay: 0.42,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );

      // Scroll-triggered section reveals
      gsap.utils.toArray('.aab-reveal-group').forEach((group) => {
        const items = group.querySelectorAll('.aab-reveal-item');
        if (!items.length) return;
        gsap.fromTo(
          items,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 84%',
              once: true,
            },
          }
        );
      });

      // Subtle parallax on aerial banner card
      const heroPhoto = pageRef.current.querySelector('.aab-parallax-media');
      if (heroPhoto) {
        gsap.to(heroPhoto, {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: heroPhoto,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      }
    },
    { scope: pageRef, dependencies: [reduced] }
  );

  return (
    <SmoothScrollProvider>
      <div ref={pageRef} className="min-h-screen text-slate-100 flex flex-col relative">
        <ScrollProgress />
        <PublicNavbar />

        <main className="flex-1">
          {/* SIGNATURE 3D HERO SECTION */}
          <section className="relative overflow-hidden border-b border-slate-400/[0.09]">
            <AuroraBackground />
            <div
              className="pointer-events-none absolute inset-0 aab-grid-bg [mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,#000_35%,transparent_100%)]"
              aria-hidden="true"
            />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-14 lg:pb-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center min-h-[520px] lg:min-h-[580px]">
                {/* Left Editorial Column */}
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6 z-10">
                  <div className="w-fit">
                    <ShinyText className="text-xs font-semibold uppercase tracking-[0.18em]">
                      Karachi&apos;s Intelligent Water Response Network
                    </ShinyText>
                  </div>

                  <h1 className="font-display font-bold text-[clamp(2.55rem,5vw,4.35rem)] leading-[1.03] tracking-[-0.035em] text-white">
                    <SplitText text="Every Drop Matters." stagger={0.07} />
                    <br />
                    <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-teal-300 bg-clip-text text-transparent">
                      <SplitText text="Every Report Creates Impact." delay={0.2} stagger={0.06} />
                    </span>
                  </h1>

                  <BlurText
                    delay={0.32}
                    text="An intelligent water response network built to make Karachi smarter, safer, and more sustainable — turning scattered street complaints into prioritized, trackable civic action."
                    className="text-base sm:text-[17px] text-slate-300/90 leading-relaxed max-w-xl"
                  />

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <MagnetButton className="aab-hero-cta">
                      <Link
                        to="/report"
                        className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl aab-btn-primary text-sm whitespace-nowrap"
                      >
                        Report a Water Issue
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </MagnetButton>
                    <MagnetButton className="aab-hero-cta" strength={0.16}>
                      <Link
                        to="/map"
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl aab-btn-secondary text-sm font-medium whitespace-nowrap"
                      >
                        Explore Live Intelligence
                        <ArrowUpRight className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                      </Link>
                    </MagnetButton>
                  </div>

                  <p className="text-xs text-slate-500 pt-1">
                    {dataSourceLabel} · Powered by real-time mapping &amp; Gemini triage
                  </p>
                </div>

                {/* Right Signature 3D Water Sphere */}
                <div className="lg:col-span-6 relative h-[360px] sm:h-[440px] lg:h-[540px] w-full">
                  <div
                    className="pointer-events-none absolute inset-10 rounded-full bg-cyan-500/12 blur-[90px]"
                    aria-hidden="true"
                  />
                  <Suspense fallback={<WaterSphereFallback />}>
                    <WaterSphereHero />
                  </Suspense>
                </div>
              </div>

              {/* Scroll indicator */}
              <div className="hidden sm:flex justify-center pt-2 pb-8">
                <a
                  href="#how-it-works"
                  className="inline-flex flex-col items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-slate-500 hover:text-cyan-300 transition-colors"
                  aria-label="Scroll to How It Works"
                >
                  <span>Scroll to explore</span>
                  <ChevronDown className="w-4 h-4 aab-float-slow" aria-hidden="true" />
                </a>
              </div>

              {/* Full-width 4-column real stats strip */}
              <div className="space-y-3.5 aab-reveal-group">
                <DemoBanner compact />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <SpotlightCard glare className="aab-reveal-item p-5 sm:p-6 rounded-2xl aab-surface">
                    <p className="text-xs font-medium text-slate-400">Recorded Reports</p>
                    <p className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2 tracking-tight">
                      <CountUp value={stats.total} />
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">{dataSourceLabel}</p>
                  </SpotlightCard>

                  <SpotlightCard glare className="aab-reveal-item p-5 sm:p-6 rounded-2xl aab-surface">
                    <p className="text-xs font-medium text-slate-400">Active Incidents</p>
                    <p className="font-display text-3xl sm:text-4xl font-semibold text-cyan-300 mt-2 tracking-tight">
                      <CountUp value={stats.active} />
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">Open for verification or action</p>
                  </SpotlightCard>

                  <SpotlightCard glare className="aab-reveal-item p-5 sm:p-6 rounded-2xl aab-surface">
                    <p className="text-xs font-medium text-slate-400">Critical Open</p>
                    <p className="font-display text-3xl sm:text-4xl font-semibold text-red-400 mt-2 tracking-tight">
                      <CountUp value={stats.critical} />
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">Flagged high-urgency issues</p>
                  </SpotlightCard>

                  <SpotlightCard glare className="aab-reveal-item p-5 sm:p-6 rounded-2xl aab-surface">
                    <p className="text-xs font-medium text-slate-400">Crisis Index Average</p>
                    <p className="font-display text-3xl sm:text-4xl font-semibold text-emerald-400 mt-2 tracking-tight">
                      <CountUp value={stats.crisisIndex} />
                      <span className="text-base font-normal text-slate-500"> / 100</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">{stats.resolved} resolved reports</p>
                  </SpotlightCard>
                </div>
              </div>
            </div>
          </section>

          {/* How It Works */}
          <section
            id="how-it-works"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-24 border-b border-slate-400/[0.09] aab-reveal-group"
          >
            <div className="max-w-2xl mb-14 space-y-3 aab-reveal-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400">
                How It Works
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-[1.12]">
                From street report to coordinated response
              </h2>
              <p className="text-slate-400 text-base leading-relaxed">
                A transparent four-stage workflow connects Karachi residents with verification administrators so critical water hazards surface first.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {WORKFLOW_STEPS.map((step) => (
                <SpotlightCard
                  key={step.number}
                  glare
                  className="aab-reveal-item p-6 rounded-2xl aab-surface-interactive flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono text-xs font-semibold text-cyan-400 tabular-nums">
                      {step.number}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-white mt-3">
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed mt-2.5">
                      {step.description}
                    </p>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </section>

          {/* 3D Karachi Water Network & Smart City Visualization */}
          <section className="relative overflow-hidden border-b border-slate-400/[0.09]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 aab-reveal-group">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-5 space-y-5 aab-reveal-item">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400">
                    3D Smart City Network · {dataSourceLabel}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-[1.12]">
                    Karachi&apos;s water pressure topology in real time
                  </h2>
                  <p className="text-slate-400 text-base leading-relaxed">
                    Every node spire rises directly from real incident density across Karachi neighborhoods, linked by live distribution arcs that highlight urgent clusters before they escalate.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <MagnetButton strength={0.18}>
                      <Link
                        to="/analytics"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl aab-btn-primary text-sm"
                      >
                        Open Crisis Analytics
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </MagnetButton>
                    <Link
                      to="/map"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl aab-btn-secondary text-sm font-medium"
                    >
                      Geographic Map
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-7 aab-reveal-item">
                  <Suspense
                    fallback={
                      <div className="h-[380px] rounded-2xl aab-surface flex items-center justify-center text-sm text-slate-400">
                        Loading 3D water network...
                      </div>
                    }
                  >
                    <WaterNetworkScene incidents={incidents} className="h-[380px] sm:h-[420px]" />
                  </Suspense>
                </div>
              </div>
            </div>
          </section>

          {/* Asymmetric Documentary Feature Highlights */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-24 border-b border-slate-400/[0.09] aab-reveal-group">
            <div className="max-w-2xl mb-14 space-y-3 aab-reveal-item">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400">
                Capabilities
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-[1.12]">
                Built for Karachi&apos;s real water challenges
              </h2>
              <p className="text-slate-400 text-base leading-relaxed">
                Pipeline bursts, monsoon ponding, supply outages, tanker coordination, and suspected contamination handled in one structured workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <SpotlightCard
                glare
                className="aab-reveal-item lg:col-span-2 rounded-2xl aab-surface-interactive"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 h-full">
                  <div className="min-h-[250px] bg-[#0a182e] overflow-hidden">
                    <img
                      src={ASSET_IMAGES.leak}
                      alt="Municipal water pipeline leakage on urban road"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="p-7 flex flex-col justify-center space-y-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-cyan-400">
                      Smart Duplicate Detection
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-white leading-snug">
                      Avoid split responses on the same pipe burst
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      Geographic distance and text similarity compare every new submission against nearby open reports. Citizens decide whether to continue as a new incident or review the existing thread.
                    </p>
                    <Link
                      to="/report"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 hover:text-cyan-200 pt-1 w-fit transition-colors"
                    >
                      Try the reporting flow
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard
                glare
                className="aab-reveal-item rounded-2xl aab-surface-interactive p-7 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div className="w-11 h-11 rounded-xl bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-white leading-snug">
                    Explainable Priority Score
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Every incident receives a transparent 0–100 score calculated from severity, category risk, recency, nearby cluster density, verification status, and unique affected areas.
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 hover:text-cyan-200 w-fit transition-colors"
                >
                  Inspect scoring analytics
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </SpotlightCard>

              {/* Wide Karachi Twilight Banner */}
              <div className="aab-reveal-item lg:col-span-3 relative h-[220px] sm:h-[260px] rounded-2xl overflow-hidden border border-slate-400/[0.14]">
                <img
                  src={ASSET_IMAGES.hero}
                  alt="Aerial twilight view of Karachi coastline, roadways, and coastal water infrastructure"
                  referrerPolicy="no-referrer"
                  className="aab-parallax-media w-full h-[115%] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#040914]/92 via-[#040914]/60 to-[#040914]/25" />
                <div className="absolute inset-0 p-7 sm:p-10 flex flex-col justify-end max-w-xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
                    City-Scale Civic Intelligence
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-semibold text-white mt-2 leading-tight">
                    Designed for Karachi&apos;s neighborhoods from Clifton to Gulshan.
                  </p>
                </div>
              </div>

              <SpotlightCard className="aab-reveal-item rounded-2xl aab-surface-interactive flex flex-col">
                <div className="h-48 bg-[#0a182e] overflow-hidden">
                  <img
                    src={ASSET_IMAGES.flood}
                    alt="Urban rainwater flooding along city boulevard"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    Monsoon Flooding &amp; Safety
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Map waterlogged corridors with severity markers and get calm safety guidance from AABWATCH AI.
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard className="aab-reveal-item rounded-2xl aab-surface-interactive flex flex-col">
                <div className="h-48 bg-[#0a182e] overflow-hidden">
                  <img
                    src={ASSET_IMAGES.tanker}
                    alt="Municipal water supply tanker on residential street"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    Shortages &amp; Tanker Requests
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Aggregate multi-day outages and household tanker needs so coordinators see true neighborhood demand.
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard className="aab-reveal-item rounded-2xl aab-surface-interactive flex flex-col">
                <div className="h-48 bg-[#0a182e] overflow-hidden">
                  <img
                    src={ASSET_IMAGES.testing}
                    alt="Clean glass vial collecting municipal water sample for inspection"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    Water Quality Screening
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Flag odor or discoloration quickly with cautious AI triage advice before laboratory verification.
                  </p>
                </div>
              </SpotlightCard>
            </div>
          </section>

          {/* Real Live Geographic Map Preview */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-24 border-b border-slate-400/[0.09] aab-reveal-group">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9 aab-reveal-item">
              <div className="max-w-xl space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400">
                  Interactive Karachi Map · {dataSourceLabel}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  See active incidents across neighborhoods
                </h2>
              </div>
              <MagnetButton strength={0.16}>
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl aab-btn-secondary text-sm font-medium whitespace-nowrap w-fit"
                >
                  <MapPin className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                  Open full-screen map
                </Link>
              </MagnetButton>
            </div>

            <div className="aab-reveal-item">
              <KarachiMap incidents={incidents} heightClass="h-[460px]" zoom={11} />
            </div>
          </section>

          {/* AI Assistant 3D Orb Showcase */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-24 aab-reveal-group">
            <SpotlightCard
              glare
              className="aab-reveal-item rounded-2xl aab-surface p-8 sm:p-10 lg:p-14"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="flex items-center gap-4">
                    <Suspense fallback={<AiOrbFallback size={56} active />}>
                      <AiOrb3D size={56} active />
                    </Suspense>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400">
                      AABWATCH AI Assistant
                    </p>
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-[1.12]">
                    Grounded guidance when water issues disrupt your day
                  </h2>
                  <p className="text-slate-400 text-base leading-relaxed max-w-2xl">
                    Powered securely by Google Gemini through the Express backend, AABWATCH AI answers reporting questions, summarizes available incident data, and offers practical safety precautions during urban flooding or contamination reports.
                  </p>
                  <ul className="space-y-3 pt-2 text-sm text-slate-300">
                    <li className="flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Never invents live supply schedules or unverified incidents</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Always separates AI triage suggestions from administrator verification</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Click the AABWATCH AI button in the bottom corner to start asking</span>
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-[#040a16]/90 border border-slate-400/[0.12] p-5 sm:p-6 space-y-3.5 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85)]">
                  <div className="flex items-center gap-2 text-xs text-slate-400 pb-3 border-b border-slate-400/[0.08]">
                    <MessageSquare className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                    <span className="font-medium text-slate-300">Sample prompt preview</span>
                  </div>
                  <div className="ml-auto max-w-[88%] rounded-xl bg-gradient-to-br from-cyan-400 to-sky-500 text-slate-950 px-4 py-2.5 text-xs font-medium leading-relaxed shadow-[0_8px_20px_-10px_rgba(34,211,238,0.55)]">
                    Tap water turned cloudy after line pressure returned. What should I do?
                  </div>
                  <div className="max-w-[94%] rounded-xl bg-slate-900/85 border border-slate-400/[0.1] text-slate-200 px-4 py-3 text-xs leading-relaxed">
                    Pause drinking or cooking with the discolored water until tested. If safe alternative supply is unavailable, boil water thoroughly before essential use and submit a Contaminated Water report with a photo and exact street location so administrators can review it.
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </section>
        </main>

        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}
