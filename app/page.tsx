import Link from "next/link";
import { CheckCircle, Bell, Shield, TrendingDown, AlertTriangle, ArrowRight, Eye, BarChart3 } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b border-gray-100 bg-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-700 rounded-lg flex items-center justify-center">
              <Eye className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">PropFirmWatch</span>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <Link href="#features" className="text-gray-600 hover:text-gray-900 text-sm">Features</Link>
            <Link href="#pricing" className="text-gray-600 hover:text-gray-900 text-sm">Pricing</Link>
            <Link href="/auth/sign-in" className="text-gray-600 hover:text-gray-900 text-sm">Sign In</Link>
            <Link href="/auth/sign-up" className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800">Start Free</Link>
          </div>
        </div>
      </nav>

      <section className="py-24 px-4 bg-gradient-to-br from-green-900 via-green-800 to-gray-900">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-green-800/50 text-green-300 border border-green-700 px-3 py-1 rounded-full text-sm font-medium mb-6">
            <AlertTriangle className="w-4 h-4" />
            Real-time prop firm rule change monitoring
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold text-white mb-6 text-balance">
            Never get blindsided<br />
            <span className="text-green-400">by a rule change again</span>
          </h1>
          <p className="text-xl text-green-200 mb-10 max-w-2xl mx-auto">
            Prop firms quietly update their rules, tighten drawdown limits, and change payout terms. PropFirmWatch monitors 50+ firms 24/7 and alerts you the moment anything changes — before you fail an evaluation.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/sign-up" className="bg-green-400 text-green-900 px-8 py-4 rounded-xl text-lg font-semibold hover:bg-green-300 transition-colors flex items-center gap-2 justify-center">
              Start Free Trial <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="#pricing" className="border border-green-700 text-green-300 px-8 py-4 rounded-xl text-lg font-semibold hover:border-green-600 hover:text-green-200 transition-colors">
              See Pricing
            </Link>
          </div>
          <p className="text-sm text-green-600 mt-4">14-day free trial · No credit card required</p>
        </div>
      </section>

      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-10">The $500 mistake every prop trader dreads</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              "Firm tightened max daily drawdown from 5% to 3%. You didn't know. Failed the evaluation.",
              "NFP news trading banned with 2-minute buffer added. You traded NFP. Account blown.",
              "Payout threshold raised from $500 to $1,000 minimum. Found out at payout time.",
              "Firm changed consistency rules — now require 30% of profits in a single day cap. Violation.",
              "Evaluation fee raised 20%. You checked last month's price. Now it's different.",
              "Firm quietly reduced scaling plan from $400K max to $200K. Your plan is worthless.",
            ].map((p, i) => (
              <div key={i} className="bg-white rounded-xl p-4 border border-red-100 flex items-start gap-3">
                <span className="text-red-400 shrink-0">⚠️</span>
                <p className="text-gray-700 text-sm">{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Intelligence for serious prop traders</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: <Bell className="w-6 h-6 text-green-700" />, title: "Rule Change Alerts", desc: "AI monitors rules pages for 50+ firms weekly. Get alerted instantly when drawdown, news rules, or payouts change. Plain-English summary of exactly what changed." },
              { icon: <Shield className="w-6 h-6 text-green-700" />, title: "Firm Health Scores", desc: "0-100 health score based on TrustPilot trends, Reddit sentiment, payout complaint velocity. Know which firms are reliable before you fund." },
              { icon: <TrendingDown className="w-6 h-6 text-green-700" />, title: "Health Decline Alerts", desc: "Get alerted when a firm's health score drops 10+ points in 30 days. Early warning before payouts slow or firm goes dark." },
              { icon: <BarChart3 className="w-6 h-6 text-green-700" />, title: "Firm Comparison", desc: "Side-by-side comparison of fees, drawdown rules, payout terms, and health scores across 50+ firms. Find the best fit for your trading style." },
              { icon: <Eye className="w-6 h-6 text-green-700" />, title: "Watchlist Monitoring", desc: "Add firms you're funded at or evaluating. Priority alerts on your watchlist firms. Never miss a change at the firm holding your capital." },
              { icon: <AlertTriangle className="w-6 h-6 text-green-700" />, title: "Community Signals", desc: "Aggregate Reddit, Discord, and ForexPeaceArmy complaint spikes. Early warning when a firm is heading south before it hits news." },
            ].map((f) => (
              <div key={f.title} className="p-6 border border-gray-100 rounded-xl hover:shadow-sm transition-shadow">
                <div className="mb-4">{f.icon}</div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-600 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20 px-4 bg-gray-50">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Less than one failed evaluation per year</h2>
          <p className="text-gray-600 mb-12">A $500 evaluation failure costs 10-17 months of PropFirmWatch.</p>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                name: "Trader",
                price: "$29",
                period: "per month",
                limit: "Monitor 5 firms",
                features: ["Email alerts on rule changes", "Firm health scores", "AI change summaries", "Watchlist (5 firms)", "Weekly digest"],
                cta: "Start Free Trial",
                hi: false,
              },
              {
                name: "Pro",
                price: "$49",
                period: "per month",
                limit: "Monitor all 50+ firms",
                features: ["Everything in Trader", "Unlimited watchlist", "Real-time alerts", "Firm comparison tool", "Health decline alerts", "Community signal aggregation", "Historical rule change archive"],
                cta: "Start Free Trial",
                hi: true,
              },
            ].map((plan) => (
              <div key={plan.name} className={`p-8 rounded-2xl border ${plan.hi ? "border-green-600 bg-green-700 shadow-lg" : "border-gray-200 bg-white"}`}>
                <div className={`text-sm font-semibold mb-2 ${plan.hi ? "text-green-300" : "text-gray-500"}`}>{plan.name}</div>
                <div className={`text-4xl font-bold mb-1 ${plan.hi ? "text-white" : "text-gray-900"}`}>{plan.price}</div>
                <div className={`text-sm mb-1 ${plan.hi ? "text-green-300" : "text-gray-500"}`}>{plan.period}</div>
                <div className={`text-xs font-medium mb-5 ${plan.hi ? "text-green-300" : "text-green-700"}`}>{plan.limit}</div>
                <ul className="space-y-3 mb-8 text-left">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle className={`w-4 h-4 shrink-0 mt-0.5 ${plan.hi ? "text-green-300" : "text-green-500"}`} />
                      <span className={`text-sm ${plan.hi ? "text-green-100" : "text-gray-600"}`}>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/auth/sign-up" className={`block text-center py-3 rounded-xl font-semibold ${plan.hi ? "bg-green-400 text-green-900 hover:bg-green-300" : "bg-gray-900 text-white hover:bg-gray-800"}`}>{plan.cta}</Link>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-500 mt-6">14-day free trial · No credit card · Annual plan available (save 20%)</p>
        </div>
      </section>

      <section className="py-16 px-4 bg-green-800">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-3">Stop getting blindsided</h2>
          <p className="text-green-300 mb-8">14-day free trial. Set up your watchlist in 2 minutes.</p>
          <Link href="/auth/sign-up" className="inline-flex items-center gap-2 bg-green-400 text-green-900 px-8 py-4 rounded-xl text-lg font-semibold hover:bg-green-300 transition-colors">
            Start Free Trial <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-10 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-700 rounded flex items-center justify-center"><Eye className="w-3 h-3 text-white" /></div>
            <span className="text-white font-semibold">PropFirmWatch</span>
          </div>
          <div className="flex gap-6 text-sm">
            <Link href="#features" className="hover:text-white">Features</Link>
            <Link href="#pricing" className="hover:text-white">Pricing</Link>
            <Link href="/auth/sign-up" className="hover:text-white">Start Free</Link>
          </div>
          <div className="text-sm">© 2026 PropFirmWatch. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
