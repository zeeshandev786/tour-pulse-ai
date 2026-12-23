import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Route,
  Calendar,
  MessageSquare,
  Lock,
  Sparkles,
  CheckCircle,
  ArrowRight,
  MapPin,
  Clock,
  Zap,
  Star,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.js';
import { registerBeta } from '../api/beta.js';

function Nav({ onJoinClick }: { onJoinClick: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur border-b border-slate-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-navy">
          <div className="w-8 h-8 rounded-lg bg-route flex items-center justify-center">
            <Route className="w-4 h-4 text-white" />
          </div>
          TourPulse AI
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#features" className="hover:text-navy transition-colors">Features</a>
          <a href="#pricing" className="hover:text-navy transition-colors">Pricing</a>
          <Link to="/elite-kit" className="hover:text-navy transition-colors">Elite Kit</Link>
          <Link to="/login" className="hover:text-navy transition-colors">Sign In</Link>
          <button
            onClick={onJoinClick}
            className="bg-route text-white px-4 py-2 rounded-lg hover:bg-navy transition-colors"
          >
            Join Beta
          </button>
        </div>

        {/* Mobile menu toggle */}
        <button className="md:hidden p-2 text-slate-600" onClick={() => setOpen(!open)}>
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 flex flex-col gap-4 text-sm font-medium">
          <a href="#features" onClick={() => setOpen(false)} className="text-slate-700">Features</a>
          <a href="#pricing" onClick={() => setOpen(false)} className="text-slate-700">Pricing</a>
          <Link to="/elite-kit" onClick={() => setOpen(false)} className="text-slate-700">Elite Kit</Link>
          <Link to="/login" onClick={() => setOpen(false)} className="text-slate-700">Sign In</Link>
          <button
            onClick={() => { setOpen(false); onJoinClick(); }}
            className="bg-route text-white px-4 py-2 rounded-lg text-center"
          >
            Join Beta
          </button>
        </div>
      )}
    </nav>
  );
}

function HeroSection({ onJoinClick }: { onJoinClick: () => void }) {
  return (
    <section className="pt-32 pb-20 px-4 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-route/10 text-route px-4 py-1.5 rounded-full text-sm font-semibold mb-6">
          <Star className="w-3.5 h-3.5" />
          Now in Beta · Join 50+ Real Estate Agents
        </div>

        <h1 className="text-4xl md:text-6xl font-bold text-navy leading-tight mb-6">
          Stop Losing Deals to<br />
          <span className="text-route">Scheduling Chaos</span>
        </h1>

        <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          TourPulse AI optimizes your showing routes, confirms appointments automatically,
          and surfaces property access codes when you arrive — all from your phone.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onJoinClick}
            className="bg-route text-white px-8 py-3.5 rounded-xl font-semibold text-lg hover:bg-navy transition-colors flex items-center justify-center gap-2"
          >
            Join the Beta <ArrowRight className="w-5 h-5" />
          </button>
          <a
            href="#features"
            className="border border-slate-200 text-slate-700 px-8 py-3.5 rounded-xl font-semibold text-lg hover:border-route hover:text-route transition-colors"
          >
            See How It Works
          </a>
        </div>

        {/* Mock UI preview */}
        <div className="mt-16 relative">
          <div className="bg-navy rounded-2xl shadow-2xl overflow-hidden max-w-3xl mx-auto">
            <div className="bg-navy px-4 py-3 flex items-center gap-2 border-b border-white/10">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="text-white/40 text-xs ml-2">TourPulse AI — Today's Tour</span>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { time: '9:30 AM', address: '142 Oak Lane', city: 'Austin, TX', status: 'Confirmed', drive: '12 min' },
                { time: '10:30 AM', address: '8801 Research Blvd', city: 'Austin, TX', status: 'Confirmed', drive: '18 min' },
                { time: '11:45 AM', address: '3200 Manor Rd', city: 'Austin, TX', status: 'Pending', drive: '8 min' },
              ].map((stop, i) => (
                <div key={i} className="bg-white/5 rounded-xl p-4 text-left border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white/60 text-xs font-medium">{stop.time}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      stop.status === 'Confirmed'
                        ? 'bg-emerald/20 text-emerald'
                        : 'bg-amber/20 text-amber'
                    }`}>
                      {stop.status}
                    </span>
                  </div>
                  <p className="text-white font-semibold text-sm">{stop.address}</p>
                  <p className="text-white/40 text-xs">{stop.city}</p>
                  <div className="flex items-center gap-1 mt-2 text-white/40 text-xs">
                    <Clock className="w-3 h-3" />
                    {stop.drive} drive
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PainPointsSection() {
  const points = [
    {
      icon: <MapPin className="w-6 h-6 text-danger" />,
      bg: 'bg-red-50',
      title: 'Wasted Journeys',
      description:
        'Clients cancel at the last minute, but you\'re already on the road. TourPulse sends automated confirmations 2 hours before each showing — with a simple reply to confirm or reschedule.',
    },
    {
      icon: <Calendar className="w-6 h-6 text-route" />,
      bg: 'bg-blue-50',
      title: 'Scheduling Conflicts',
      description:
        'Double bookings and impossible travel windows cost you deals and credibility. AI-powered scheduling checks travel time, existing commitments and buffers before confirming any slot.',
    },
    {
      icon: <Zap className="w-6 h-6 text-amber" />,
      bg: 'bg-yellow-50',
      title: 'Slow Lead Response',
      description:
        'The first agent to respond wins the client. TourPulse\'s public booking link lets leads self-schedule from your real available times — no back-and-forth, no delays.',
    },
  ];

  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-navy mb-4">
            Real Problems. Real Agents. Real Losses.
          </h2>
          <p className="text-slate-500 text-lg max-w-xl mx-auto">
            Every one of these costs you time, money and reputation every single week.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {points.map((p) => (
            <div key={p.title} className="rounded-2xl border border-slate-100 p-8 hover:shadow-md transition-shadow">
              <div className={`w-12 h-12 ${p.bg} rounded-xl flex items-center justify-center mb-5`}>
                {p.icon}
              </div>
              <h3 className="text-xl font-bold text-navy mb-3">{p.title}</h3>
              <p className="text-slate-500 leading-relaxed">{p.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const features = [
    {
      icon: <Route className="w-7 h-7 text-route" />,
      tag: 'Smart Routing',
      title: 'The optimal route, automatically',
      description:
        'TourPulse calculates the most efficient showing sequence using live traffic data, your existing calendar commitments, and configurable travel buffers between every property. Reorder a stop and the whole route recalculates in seconds.',
      bullets: ['Traffic-aware drive-time estimates', 'Up to 10 stops per tour', 'One-tap navigation to each property'],
      visual: 'route',
    },
    {
      icon: <MessageSquare className="w-7 h-7 text-route" />,
      tag: 'SMS Automation',
      title: 'Never drive to an empty showing again',
      description:
        '2 hours before each showing, buyers receive a confirmation SMS. Reply C to confirm, R to reschedule. No response after 45 minutes? You\'re alerted immediately so you can decide whether to go.',
      bullets: ['Automated 2-hour reminder', 'Instant reschedule link on reply R', '45-minute no-response alert'],
      visual: 'sms',
    },
    {
      icon: <Lock className="w-7 h-7 text-route" />,
      tag: 'Property Access',
      title: 'Access codes surface when you arrive',
      description:
        'Lockbox codes, gate codes, and showing instructions appear on your screen when you reach the property — encrypted, protected, and never shared publicly. Manual reveal always available as a fallback.',
      bullets: ['Encrypted at rest with AES-256', 'Location-triggered reveal', 'Never exposed outside your account'],
      visual: 'access',
    },
    {
      icon: <Sparkles className="w-7 h-7 text-route" />,
      tag: 'AI Assistant',
      title: 'Know your day before it starts',
      description:
        'Every morning, TourPulse AI summarizes your schedule, flags unconfirmed showings, identifies potential conflicts, and highlights buyers who need follow-up — grounded entirely in your real data.',
      bullets: ['Daily briefing with linked actions', 'Buyer-property matching', 'Personalized follow-up drafts'],
      visual: 'ai',
    },
  ];

  return (
    <section id="features" className="py-20 px-4 bg-slate-50">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-navy mb-4">
            Everything You Need to Run a Better Showing Day
          </h2>
          <p className="text-slate-500 text-lg max-w-xl mx-auto">
            Built specifically for agents who spend their days moving between properties.
          </p>
        </div>

        <div className="space-y-16">
          {features.map((f, i) => (
            <div
              key={f.tag}
              className={`flex flex-col ${i % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'} gap-10 items-center`}
            >
              {/* Text */}
              <div className="flex-1">
                <div className="inline-flex items-center gap-2 bg-route/10 text-route px-3 py-1 rounded-full text-sm font-semibold mb-4">
                  {f.icon}
                  {f.tag}
                </div>
                <h3 className="text-2xl md:text-3xl font-bold text-navy mb-4">{f.title}</h3>
                <p className="text-slate-500 leading-relaxed mb-6">{f.description}</p>
                <ul className="space-y-2">
                  {f.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-3 text-slate-700">
                      <CheckCircle className="w-5 h-5 text-emerald flex-shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Visual placeholder */}
              <div className="flex-1 w-full">
                <FeatureVisual type={f.visual} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureVisual({ type }: { type: string }) {
  if (type === 'route') {
    return (
      <div className="bg-navy rounded-2xl p-6 shadow-xl">
        <p className="text-white/40 text-xs font-medium mb-4 uppercase tracking-widest">Today's Tour · 3 Stops</p>
        <div className="space-y-3">
          {[
            { label: 'Start', address: 'Your Office', time: '9:00 AM', drive: null, color: 'bg-route' },
            { label: '1', address: '142 Oak Lane, Austin', time: '9:30 AM', drive: '12 min', color: 'bg-white' },
            { label: '2', address: '8801 Research Blvd', time: '10:30 AM', drive: '18 min', color: 'bg-white' },
            { label: '3', address: '3200 Manor Rd', time: '11:45 AM', drive: '8 min', color: 'bg-white' },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full ${s.color} ${s.label === 'Start' ? 'text-white' : 'text-navy'} flex items-center justify-center text-xs font-bold flex-shrink-0`}>
                {s.label === 'Start' ? <MapPin className="w-4 h-4" /> : s.label}
              </div>
              <div className="flex-1">
                <p className="text-white text-sm font-medium">{s.address}</p>
                <p className="text-white/40 text-xs">{s.time}{s.drive ? ` · ${s.drive} drive` : ''}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-white/10 flex justify-between text-xs text-white/40">
          <span>Total drive: 38 min</span>
          <span className="text-emerald font-medium">Optimized ✓</span>
        </div>
      </div>
    );
  }

  if (type === 'sms') {
    return (
      <div className="bg-slate-900 rounded-2xl p-6 shadow-xl">
        <p className="text-white/40 text-xs font-medium mb-4 uppercase tracking-widest">SMS Confirmation Flow</p>
        <div className="space-y-3">
          {[
            { from: 'TourPulse', msg: 'Hi Sarah! Reminder: showing at 142 Oak Lane tomorrow at 9:30 AM. Reply C to confirm or R to reschedule.', time: '7:30 AM', out: false },
            { from: 'Sarah M.', msg: 'C', time: '7:42 AM', out: true },
            { from: 'TourPulse', msg: 'Great, your showing is confirmed! See you tomorrow at 9:30 AM.', time: '7:42 AM', out: false },
          ].map((m, i) => (
            <div key={i} className={`flex ${m.out ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                m.out ? 'bg-route text-white rounded-br-sm' : 'bg-white/10 text-white rounded-bl-sm'
              }`}>
                <p>{m.msg}</p>
                <p className={`text-xs mt-1 ${m.out ? 'text-white/60' : 'text-white/40'}`}>{m.time}</p>
              </div>
            </div>
          ))}
          <div className="bg-emerald/20 rounded-xl px-4 py-2 text-emerald text-sm font-medium text-center">
            Showing confirmed · Agent notified
          </div>
        </div>
      </div>
    );
  }

  if (type === 'access') {
    return (
      <div className="bg-navy rounded-2xl p-6 shadow-xl">
        <p className="text-white/40 text-xs font-medium mb-4 uppercase tracking-widest">Property Access · 142 Oak Lane</p>
        <div className="space-y-4">
          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <p className="text-white/40 text-xs mb-2">Lockbox Code</p>
            <div className="flex items-center justify-between">
              <p className="text-white font-mono text-2xl tracking-widest">4821</p>
              <span className="text-xs text-emerald bg-emerald/20 px-2 py-1 rounded-full">Revealed</span>
            </div>
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <p className="text-white/40 text-xs mb-2">Gate Code</p>
            <div className="flex items-center justify-between">
              <p className="text-white font-mono text-2xl tracking-widest">9#0471</p>
              <span className="text-xs text-emerald bg-emerald/20 px-2 py-1 rounded-full">Revealed</span>
            </div>
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <p className="text-white/40 text-xs mb-2">Showing Instructions</p>
            <p className="text-white/80 text-sm">Ring doorbell first, then wait 30 seconds before entering. Seller's dog is kenneled in laundry room.</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-white/40 text-xs">
          <Lock className="w-3.5 h-3.5" />
          AES-256 encrypted · Only visible to you
        </div>
      </div>
    );
  }

  // AI
  return (
    <div className="bg-navy rounded-2xl p-6 shadow-xl">
      <p className="text-white/40 text-xs font-medium mb-4 uppercase tracking-widest">AI Daily Briefing · Dec 23</p>
      <div className="bg-route/20 border border-route/30 rounded-xl p-4 mb-4">
        <div className="flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-route mt-0.5 flex-shrink-0" />
          <p className="text-white/90 text-sm leading-relaxed">
            You have <strong className="text-white">3 showings</strong> today. 2 are confirmed.
            <strong className="text-amber"> 1 showing at 11:45 AM has not responded</strong> — consider calling ahead.
            Marcus Chen viewed 2 properties last week with no follow-up yet.
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {[
          { label: 'Follow up with Marcus Chen', priority: 'High', color: 'text-danger' },
          { label: 'Confirm 11:45 AM showing manually', priority: 'Urgent', color: 'text-amber' },
          { label: 'Review tomorrow\'s route', priority: 'Normal', color: 'text-white/40' },
        ].map((a) => (
          <div key={a.label} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
            <span className="text-white/80 text-sm">{a.label}</span>
            <span className={`text-xs font-medium ${a.color}`}>{a.priority}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HowItWorksSection() {
  const steps = [
    {
      num: '01',
      title: 'Connect Your Calendar',
      description: 'Link Google Calendar or Microsoft Outlook in one click. TourPulse reads your existing commitments and blocks time automatically.',
    },
    {
      num: '02',
      title: 'Share Your Booking Link',
      description: 'Send your personal booking link to any lead. Buyers pick from your real available times — no back-and-forth required.',
    },
    {
      num: '03',
      title: 'TourPulse Does the Rest',
      description: 'Routing, confirmations, access codes, and AI briefings — all handled automatically while you focus on closing deals.',
    },
  ];

  return (
    <section className="py-20 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-navy mb-4">Up and Running in Minutes</h2>
          <p className="text-slate-500 text-lg max-w-xl mx-auto">
            Onboarding takes under 3 minutes. No complex setup. No IT help required.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((s) => (
            <div key={s.num} className="relative">
              <div className="text-6xl font-black text-slate-100 mb-4 select-none">{s.num}</div>
              <h3 className="text-xl font-bold text-navy mb-3">{s.title}</h3>
              <p className="text-slate-500 leading-relaxed">{s.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingSection({ onJoinClick }: { onJoinClick: () => void }) {
  const plans = [
    {
      name: 'Basic',
      price: '$39',
      tagline: 'Perfect for solo agents getting started',
      features: [
        'Smart route optimization',
        'Google & Outlook calendar sync',
        'Automated SMS confirmations',
        'Property access codes',
        'Daily agenda view',
        'Mileage tracking & CSV export',
        'AI daily briefing',
      ],
      cta: 'Join Beta',
      highlighted: false,
      planInterest: 'basic' as const,
    },
    {
      name: 'Professional',
      price: '$49',
      tagline: 'For agents ready to scale their business',
      features: [
        'Everything in Basic',
        'Branded public booking page',
        'CRM & lead source integration',
        'Buyer-property AI matching',
        'Personalized follow-up drafts',
        'Extended AI assistant',
        'Priority support',
      ],
      cta: 'Join Beta',
      highlighted: true,
      planInterest: 'professional' as const,
    },
    {
      name: 'Premium',
      price: '$69',
      tagline: 'For teams and brokerage groups',
      features: [
        'Everything in Professional',
        'Team dashboard & visibility',
        'Location-based lead allocation',
        'Team showing analytics',
        'Multi-agent management',
        'Higher AI usage limits',
        'Dedicated onboarding',
      ],
      cta: 'Join Beta',
      highlighted: false,
      planInterest: 'premium' as const,
    },
  ];

  return (
    <section id="pricing" className="py-20 px-4 bg-slate-50">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-navy mb-4">Simple, Transparent Pricing</h2>
          <p className="text-slate-500 text-lg max-w-xl mx-auto">
            14-day free trial on all plans. No credit card required to join the beta.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 items-start">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-8 ${
                plan.highlighted
                  ? 'bg-navy text-white shadow-2xl ring-2 ring-route scale-105'
                  : 'bg-white border border-slate-200 shadow-sm'
              }`}
            >
              {plan.highlighted && (
                <div className="inline-block bg-route text-white text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wide">
                  Most Popular
                </div>
              )}
              <h3 className={`text-xl font-bold mb-1 ${plan.highlighted ? 'text-white' : 'text-navy'}`}>
                {plan.name}
              </h3>
              <p className={`text-sm mb-6 ${plan.highlighted ? 'text-white/60' : 'text-slate-400'}`}>
                {plan.tagline}
              </p>
              <div className="flex items-end gap-1 mb-8">
                <span className={`text-4xl font-black ${plan.highlighted ? 'text-white' : 'text-navy'}`}>
                  {plan.price}
                </span>
                <span className={`text-sm mb-1.5 ${plan.highlighted ? 'text-white/60' : 'text-slate-400'}`}>/month</span>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <CheckCircle className={`w-4.5 h-4.5 flex-shrink-0 mt-0.5 ${plan.highlighted ? 'text-route' : 'text-emerald'}`} />
                    <span className={`text-sm ${plan.highlighted ? 'text-white/80' : 'text-slate-600'}`}>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={onJoinClick}
                className={`w-full py-3 rounded-xl font-semibold transition-colors ${
                  plan.highlighted
                    ? 'bg-route text-white hover:bg-blue-500'
                    : 'border border-slate-200 text-navy hover:border-route hover:text-route'
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>

        <p className="text-center text-slate-400 text-sm mt-8">
          Elite Kit member?{' '}
          <Link to="/elite-kit" className="text-route font-medium hover:underline">
            Claim your 50% discount here
          </Link>
        </p>
      </div>
    </section>
  );
}

function BetaRegistrationSection({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '',
    brokerageName: '', planInterest: 'unsure' as const,
  });
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('loading');
    setErrorMsg('');
    try {
      await registerBeta({ ...form, source: 'main' });
      setState('success');
    } catch (err) {
      setState('error');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  return (
    <section ref={sectionRef} id="beta" className="py-20 px-4 bg-navy">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-route/20 text-route px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
            <Star className="w-3.5 h-3.5" />
            Private Beta · Limited Spots
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Join the TourPulse Beta
          </h2>
          <p className="text-white/60 text-lg">
            Get full access while we're in beta. Help shape the product and lock in founding member pricing at launch.
          </p>
        </div>

        {state === 'success' ? (
          <div className="bg-white/5 border border-emerald/30 rounded-2xl p-10 text-center">
            <div className="w-16 h-16 bg-emerald/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-emerald" />
            </div>
            <h3 className="text-white text-xl font-bold mb-2">You're on the list!</h3>
            <p className="text-white/60">
              We'll be in touch within 24 hours with your beta access details.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-2xl p-8 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-white/60 text-sm font-medium mb-1.5">First Name</label>
                <input
                  required
                  value={form.firstName}
                  onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                  placeholder="Jane"
                  className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-route"
                />
              </div>
              <div>
                <label className="block text-white/60 text-sm font-medium mb-1.5">Last Name</label>
                <input
                  required
                  value={form.lastName}
                  onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                  placeholder="Smith"
                  className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-route"
                />
              </div>
            </div>

            <div>
              <label className="block text-white/60 text-sm font-medium mb-1.5">Email Address</label>
              <input
                required type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="jane@realty.com"
                className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-route"
              />
            </div>

            <div>
              <label className="block text-white/60 text-sm font-medium mb-1.5">
                Brokerage <span className="text-white/30">(optional)</span>
              </label>
              <input
                value={form.brokerageName}
                onChange={(e) => setForm((f) => ({ ...f, brokerageName: e.target.value }))}
                placeholder="Keller Williams, RE/MAX, etc."
                className="w-full bg-white/10 border border-white/10 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:border-route"
              />
            </div>

            <div>
              <label className="block text-white/60 text-sm font-medium mb-1.5">Plan Interest</label>
              <select
                value={form.planInterest}
                onChange={(e) => setForm((f) => ({ ...f, planInterest: e.target.value as typeof form.planInterest }))}
                className="w-full bg-white/10 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-route appearance-none"
              >
                <option value="unsure" className="text-navy">Not sure yet</option>
                <option value="basic" className="text-navy">Basic — $39/month</option>
                <option value="professional" className="text-navy">Professional — $49/month</option>
                <option value="premium" className="text-navy">Premium — $69/month</option>
              </select>
            </div>

            {state === 'error' && (
              <p className="text-danger text-sm bg-red-900/20 border border-danger/30 rounded-xl px-4 py-3">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={state === 'loading'}
              className="w-full bg-route text-white py-3.5 rounded-xl font-semibold text-lg hover:bg-blue-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {state === 'loading' ? 'Submitting…' : (
                <>Request Beta Access <ArrowRight className="w-5 h-5" /></>
              )}
            </button>

            <p className="text-white/30 text-xs text-center">
              No credit card required. We'll reach out within 24 hours.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

function Footer() {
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
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <Link to="/elite-kit" className="hover:text-white transition-colors">Elite Kit</Link>
          <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
        </nav>
        <p className="text-sm">© {new Date().getFullYear()} TourPulse AI. All rights reserved.</p>
      </div>
    </footer>
  );
}

export function LandingPage() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const betaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (status === 'authenticated') {
      const isMobile = window.matchMedia('(max-width: 767px)').matches;
      navigate(isMobile ? '/today' : '/schedule', { replace: true });
    }
  }, [status, navigate]);

  if (status === 'loading' || status === 'authenticated') return null;

  function scrollToBeta() {
    betaRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-white">
      <Nav onJoinClick={scrollToBeta} />
      <HeroSection onJoinClick={scrollToBeta} />
      <PainPointsSection />
      <FeaturesSection />
      <HowItWorksSection />
      <PricingSection onJoinClick={scrollToBeta} />
      <BetaRegistrationSection sectionRef={betaRef} />
      <Footer />
    </div>
  );
}
