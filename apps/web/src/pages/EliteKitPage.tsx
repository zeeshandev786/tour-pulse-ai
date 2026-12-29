import { useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Route,
  CheckCircle,
  ArrowRight,
  Star,
  Crown,
  Gift,
  Zap,
  Shield,
  Users,
  ChevronLeft,
  MessageSquare,
  Lock,
  Sparkles,
  Calendar,
} from 'lucide-react';
import { registerBeta } from '../api/beta.js';
import type { BetaRegisterInput } from '../api/beta.js';

function EliteNav() {
  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur border-b border-slate-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-navy">
          <div className="w-8 h-8 rounded-lg bg-route flex items-center justify-center">
            <Route className="w-4 h-4 text-white" />
          </div>
          TourPulse AI
        </Link>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="hidden sm:flex items-center gap-1 text-sm text-slate-500 hover:text-navy transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to main site
          </Link>
          <Link
            to="/login"
            className="text-sm font-medium text-slate-600 hover:text-navy transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    </nav>
  );
}

function EliteHero({ onClaimClick }: { onClaimClick: () => void }) {
  return (
    <section className="pt-24 pb-16 px-4 bg-gradient-to-b from-navy to-[#0a1f36] relative overflow-hidden">
      {/* Decorative background ring */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[600px] h-[600px] rounded-full border border-white/5" />
        <div className="absolute w-[800px] h-[800px] rounded-full border border-white/[0.03]" />
      </div>

      <div className="max-w-4xl mx-auto text-center relative">
        <div className="inline-flex items-center gap-2 bg-amber/20 text-amber px-5 py-2 rounded-full text-sm font-bold mb-8 uppercase tracking-wide">
          <Crown className="w-4 h-4" />
          Elite Luxury Listing Presentation Kit — Exclusive Offer
        </div>

        <h1 className="text-4xl md:text-6xl font-black text-white leading-tight mb-6">
          Get TourPulse AI at<br />
          <span className="text-amber">50% Off</span> for 3 Months
        </h1>

        <p className="text-white/60 text-lg md:text-xl max-w-2xl mx-auto mb-8 leading-relaxed">
          Buyers of the <strong className="text-white">Elite Luxury Listing Presentation Kit</strong> ($97 one-time) unlock 50% off their first three paid months on Professional or Premium — after the 14-day free trial.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
          <button
            onClick={onClaimClick}
            className="bg-amber text-navy px-8 py-4 rounded-xl font-bold text-lg hover:bg-yellow-400 transition-colors flex items-center gap-2 shadow-lg shadow-amber/30"
          >
            <Gift className="w-5 h-5" />
            Request Elite Kit Beta Access
          </button>
          <Link
            to="/"
            className="text-white/60 text-sm hover:text-white transition-colors flex items-center gap-1"
          >
            View all plans
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Pricing cards preview */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-2xl mx-auto">
          {[
            {
              name: 'Professional',
              regular: '$49',
              elite: '$24.50',
              tagline: 'Most popular for solo agents',
            },
            {
              name: 'Premium',
              regular: '$69',
              elite: '$34.50',
              tagline: 'Best for teams & brokerages',
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-6 text-left relative overflow-hidden"
            >
              <div className="absolute top-3 right-3 bg-amber text-navy text-xs font-bold px-2 py-0.5 rounded-full">
                50% off
              </div>
              <p className="text-white/40 text-xs font-medium uppercase tracking-widest mb-1">{plan.name}</p>
              <div className="flex items-end gap-2 mb-1">
                <span className="text-3xl font-black text-white">{plan.elite}</span>
                <span className="text-white/40 text-sm mb-1">/mo</span>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-white/30 text-sm line-through">{plan.regular}/mo</span>
                <span className="text-emerald text-xs font-medium">for first 3 months</span>
              </div>
              <p className="text-white/40 text-xs">{plan.tagline}</p>
            </div>
          ))}
        </div>

        <p className="text-white/30 text-sm mt-6">
          14-day free trial · 50% off months 1–3 after trial · Standard rate from month 4 · Cancel any time
        </p>
      </div>
    </section>
  );
}

function WhatIsEliteKit() {
  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-amber/10 text-amber px-3 py-1 rounded-full text-sm font-semibold mb-5">
              <Crown className="w-4 h-4" />
              About the Kit
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-navy mb-5 leading-snug">
              The Elite Luxury Listing Presentation Kit
            </h2>
            <p className="text-slate-500 text-lg leading-relaxed mb-4">
              A <strong className="text-navy">$97 one-time purchase</strong> for agents presenting premium and luxury listings to buyers. The Kit includes everything you need to win the room:
            </p>
            <ul className="space-y-2 mb-6">
              {[
                'Editable 22-slide Canva listing presentation',
                'Objection-Handling Power Notes',
                'Seamless Marketing Engine Framework',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-slate-600">
                  <CheckCircle className="w-4 h-4 text-amber mt-0.5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="text-slate-500 leading-relaxed">
              TourPulse AI pairs naturally with the Kit: route-optimised showings, encrypted property access codes, and automation tools that let you focus on buyers — not logistics.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-5">
            {[
              {
                icon: <Route className="w-6 h-6 text-route" />,
                bg: 'bg-blue-50',
                title: 'Smart Routing',
                desc: 'Optimal showing sequences with live traffic and buffer time.',
              },
              {
                icon: <MessageSquare className="w-6 h-6 text-route" />,
                bg: 'bg-blue-50',
                title: 'SMS Automation',
                desc: 'Auto-confirmation 2 hours before every showing.',
              },
              {
                icon: <Lock className="w-6 h-6 text-navy" />,
                bg: 'bg-slate-100',
                title: 'Access Codes',
                desc: 'Encrypted lockbox & gate codes surface on arrival.',
              },
              {
                icon: <Sparkles className="w-6 h-6 text-amber" />,
                bg: 'bg-yellow-50',
                title: 'AI Briefing',
                desc: 'Daily summary of your schedule, leads, and follow-ups.',
              },
              {
                icon: <Calendar className="w-6 h-6 text-emerald" />,
                bg: 'bg-green-50',
                title: 'Calendar Sync',
                desc: 'Two-way sync with Google Calendar & Outlook.',
              },
              {
                icon: <Users className="w-6 h-6 text-route" />,
                bg: 'bg-blue-50',
                title: 'Team Tools',
                desc: 'Multi-agent dashboard and visibility (Premium).',
              },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-slate-100 p-5">
                <div className={`w-10 h-10 ${item.bg} rounded-lg flex items-center justify-center mb-3`}>
                  {item.icon}
                </div>
                <h4 className="text-sm font-bold text-navy mb-1">{item.title}</h4>
                <p className="text-slate-400 text-xs leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PricingComparison({ onClaimClick }: { onClaimClick: () => void }) {
  return (
    <section className="py-20 px-4 bg-slate-50">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-navy mb-4">
            Your Elite Kit Pricing
          </h2>
          <p className="text-slate-500 text-lg max-w-xl mx-auto">
            Exclusive discount applies to Professional and Premium plans.
            Basic plan is not eligible for the Elite Kit promotion.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {[
            {
              name: 'Professional',
              regular: 49,
              elite: 24.5,
              tagline: 'For agents ready to scale their business',
              features: [
                'Smart route optimization',
                'Automated SMS confirmations',
                'Property access codes (AES-256)',
                'AI daily briefing',
                'Branded public booking page',
                'CRM & lead source integration',
                'Buyer-property AI matching',
                'Personalized follow-up drafts',
                'Priority support',
              ],
              highlighted: false,
            },
            {
              name: 'Premium',
              regular: 69,
              elite: 34.5,
              tagline: 'For teams and brokerage groups',
              features: [
                'Everything in Professional',
                'Team dashboard & visibility',
                'Location-based lead allocation',
                'Team showing analytics',
                'Multi-agent management',
                'Higher AI usage limits',
                'Dedicated onboarding session',
              ],
              highlighted: true,
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-8 relative overflow-hidden ${
                plan.highlighted
                  ? 'bg-navy text-white shadow-2xl ring-2 ring-amber'
                  : 'bg-white border border-slate-200 shadow-sm'
              }`}
            >
              <div className="absolute top-4 right-4 bg-amber text-navy text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                50% off
              </div>

              <h3 className={`text-xl font-bold mb-1 ${plan.highlighted ? 'text-white' : 'text-navy'}`}>
                {plan.name}
              </h3>
              <p className={`text-sm mb-6 ${plan.highlighted ? 'text-white/60' : 'text-slate-400'}`}>
                {plan.tagline}
              </p>

              {/* Pricing */}
              <div className="mb-6">
                <div className="flex items-end gap-2 mb-1">
                  <span className={`text-4xl font-black ${plan.highlighted ? 'text-amber' : 'text-route'}`}>
                    ${plan.elite}
                  </span>
                  <span className={`text-sm mb-1.5 ${plan.highlighted ? 'text-white/50' : 'text-slate-400'}`}>
                    /month
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-sm line-through ${plan.highlighted ? 'text-white/30' : 'text-slate-300'}`}>
                    ${plan.regular}/month
                  </span>
                  <span className="text-emerald text-xs font-semibold">months 1–3 after trial</span>
                </div>
                <p className={`text-xs mt-1 ${plan.highlighted ? 'text-white/40' : 'text-slate-400'}`}>
                  14-day free trial, then ${plan.elite}/month × 3, then ${plan.regular}/month
                </p>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <CheckCircle
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        plan.highlighted ? 'text-amber' : 'text-emerald'
                      }`}
                    />
                    <span className={`text-sm ${plan.highlighted ? 'text-white/80' : 'text-slate-600'}`}>
                      {f}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                onClick={onClaimClick}
                className={`w-full py-3.5 rounded-xl font-semibold transition-colors ${
                  plan.highlighted
                    ? 'bg-amber text-navy hover:bg-yellow-400'
                    : 'border-2 border-route text-route hover:bg-route hover:text-white'
                }`}
              >
                Request Elite Kit Beta Access
              </button>
            </div>
          ))}
        </div>

        {/* Basic plan note */}
        <div className="mt-8 bg-white border border-slate-100 rounded-xl p-6 text-center">
          <p className="text-slate-500 text-sm">
            Looking for the <strong className="text-navy">Basic plan</strong> at $39/month?{' '}
            <Link to="/#beta" className="text-route font-medium hover:underline">
              Register on the main page
            </Link>{' '}
            — Basic is not eligible for the Elite Kit promotion.
          </p>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      num: '01',
      icon: <Gift className="w-5 h-5 text-amber" />,
      title: 'Register below',
      description:
        'Fill out the short form with your name, email, and plan preference. We verify your Elite Kit membership automatically.',
    },
    {
      num: '02',
      icon: <Zap className="w-5 h-5 text-route" />,
      title: 'Get your access link',
      description:
        'Within 24 hours you\'ll receive a beta invite with your discount code pre-applied. No manual entry required.',
    },
    {
      num: '03',
      icon: <Shield className="w-5 h-5 text-emerald" />,
      title: 'Start your trial',
      description:
        'Full 14-day free trial first. If you love it, your discount kicks in automatically at month end — 50% off for 3 full months.',
    },
  ];

  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-navy mb-4">
            How to Claim Your Discount
          </h2>
          <p className="text-slate-500 text-lg max-w-xl mx-auto">
            Three steps. Under 2 minutes. No credit card during trial.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((s) => (
            <div key={s.num} className="relative">
              <div className="text-6xl font-black text-slate-100 mb-2 select-none leading-none">{s.num}</div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  {s.icon}
                </div>
                <h3 className="text-lg font-bold text-navy">{s.title}</h3>
              </div>
              <p className="text-slate-500 leading-relaxed text-sm">{s.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function EliteRegistrationSection({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const [form, setForm] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    brokerageName: string;
    planInterest: 'professional' | 'premium' | 'unsure';
    eliteKitNotes: string;
  }>({
    firstName: '',
    lastName: '',
    email: '',
    brokerageName: '',
    planInterest: 'professional',
    eliteKitNotes: '',
  });
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('loading');
    setErrorMsg('');
    try {
      const payload: BetaRegisterInput = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        brokerageName: form.brokerageName || undefined,
        planInterest: form.planInterest,
        source: 'elite_kit',
        eliteKitNotes: form.eliteKitNotes || undefined,
      };
      await registerBeta(payload);
      setState('success');
    } catch (err) {
      setState('error');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  return (
    <section ref={sectionRef} id="claim" className="py-20 px-4 bg-gradient-to-b from-navy to-[#0a1f36]">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-amber/20 text-amber px-5 py-2 rounded-full text-sm font-bold mb-5 uppercase tracking-wide">
            <Crown className="w-4 h-4" />
            Elite Luxury Listing Presentation Kit
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Request Elite Kit Beta Access
          </h2>
          <p className="text-white/60 text-lg">
            Submit your request and we'll review it within 24 hours. Your 50% discount off the first three paid months will be applied when billing launches.
          </p>
        </div>

        {state === 'success' ? (
          <div className="bg-white/5 border border-amber/30 rounded-2xl p-10 text-center">
            <div className="w-16 h-16 bg-amber/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Crown className="w-8 h-8 text-amber" />
            </div>
            <h3 className="text-white text-xl font-bold mb-2">
              Discount request received.
            </h3>
            <p className="text-white/60 mb-4">
              We'll review your request and send your beta access invite within 24 hours. Discount codes will be applied when billing launches.
            </p>
            <p className="text-amber text-sm font-medium">
              Check your email — including spam/promotions.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-2xl p-8 space-y-5">
            {/* Name row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-white/60 text-sm font-medium mb-1.5">First Name</label>
                <input
                  required
                  value={form.firstName}
                  onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                  placeholder="Jane"
                  className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-amber"
                />
              </div>
              <div>
                <label className="block text-white/60 text-sm font-medium mb-1.5">Last Name</label>
                <input
                  required
                  value={form.lastName}
                  onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                  placeholder="Smith"
                  className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-amber"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-white/60 text-sm font-medium mb-1.5">Email Address</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="jane@realty.com"
                className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-amber"
              />
            </div>

            {/* Brokerage */}
            <div>
              <label className="block text-white/60 text-sm font-medium mb-1.5">
                Brokerage <span className="text-white/30">(optional)</span>
              </label>
              <input
                value={form.brokerageName}
                onChange={(e) => setForm((f) => ({ ...f, brokerageName: e.target.value }))}
                placeholder="Keller Williams, Compass, Sotheby's, etc."
                className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-amber"
              />
            </div>

            {/* Plan interest — only Pro and Premium eligible */}
            <div>
              <label className="block text-white/60 text-sm font-medium mb-1.5">Plan Interest</label>
              <select
                value={form.planInterest}
                onChange={(e) =>
                  setForm((f) => ({ ...f, planInterest: e.target.value as typeof form.planInterest }))
                }
                className="w-full bg-white/10 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-amber appearance-none"
              >
                <option value="professional" className="text-navy">Professional — $24.50/mo (reg $49)</option>
                <option value="premium" className="text-navy">Premium — $34.50/mo (reg $69)</option>
                <option value="unsure" className="text-navy">Not sure yet</option>
              </select>
              <p className="text-white/30 text-xs mt-1.5">
                Discount applies to Professional and Premium only · Basic plan not eligible
              </p>
            </div>

            {/* Elite Kit notes */}
            <div>
              <label className="block text-white/60 text-sm font-medium mb-1.5">
                How did you hear about the Elite Kit?{' '}
                <span className="text-white/30">(optional)</span>
              </label>
              <textarea
                value={form.eliteKitNotes}
                onChange={(e) => setForm((f) => ({ ...f, eliteKitNotes: e.target.value }))}
                placeholder="e.g. from the Elite Luxury Kit newsletter, colleague referral, etc."
                rows={3}
                className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-amber resize-none"
              />
            </div>

            {/* Terms note */}
            <div className="bg-amber/10 border border-amber/20 rounded-xl px-4 py-3">
              <p className="text-amber/80 text-xs leading-relaxed">
                <strong className="text-amber">Offer terms:</strong> Kit buyers (Elite Luxury Listing Presentation Kit, $97 one-time) receive 50% off the first three paid months after the 14-day free trial — Professional at $24.50/month (then $49/month) or Premium at $34.50/month (then $69/month). Basic ($39/month) is excluded. No card required during the trial. This is a beta access request; discount codes will be applied when billing launches at Milestone 7.
              </p>
            </div>

            {state === 'error' && (
              <p className="text-danger text-sm bg-red-900/20 border border-danger/30 rounded-xl px-4 py-3">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={state === 'loading'}
              className="w-full bg-amber text-navy py-3.5 rounded-xl font-bold text-lg hover:bg-yellow-400 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-amber/20"
            >
              {state === 'loading' ? 'Submitting…' : (
                <>
                  <Crown className="w-5 h-5" />
                  Request Elite Kit Beta Access
                </>
              )}
            </button>

            <p className="text-white/30 text-xs text-center">
              No credit card required during trial. We verify membership before activating your discount.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

function EliteFooter() {
  return (
    <footer className="bg-slate-900 text-white/40 py-10 px-4">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-white font-semibold">
          <div className="w-7 h-7 rounded-lg bg-route flex items-center justify-center">
            <Route className="w-3.5 h-3.5 text-white" />
          </div>
          TourPulse AI
        </div>
        <nav className="flex items-center gap-6 text-sm">
          <Link to="/#features" className="hover:text-white transition-colors">Features</Link>
          <Link to="/#pricing" className="hover:text-white transition-colors">Pricing</Link>
          <Link to="/elite-kit" className="text-amber hover:text-yellow-400 transition-colors font-medium">Elite Kit</Link>
          <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
        </nav>
        <p className="text-sm">© {new Date().getFullYear()} TourPulse AI. All rights reserved.</p>
      </div>
    </footer>
  );
}

export function EliteKitPage() {
  const claimRef = useRef<HTMLElement>(null);

  function scrollToClaim() {
    claimRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-white">
      <EliteNav />
      <EliteHero onClaimClick={scrollToClaim} />
      <WhatIsEliteKit />
      <PricingComparison onClaimClick={scrollToClaim} />
      <HowItWorks />
      <EliteRegistrationSection sectionRef={claimRef} />
      <EliteFooter />
    </div>
  );
}
