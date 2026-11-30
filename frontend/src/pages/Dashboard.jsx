
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  CircleDollarSign,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import { useAuth } from "../context/AuthContext";
import { fetchHealth } from "../api/auth";
import { fetchAnalytics } from "../api/analytics";

const periods = [
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
  { label: "6 Months", value: "6m" },
  { label: "1 Year", value: "1y" },
];

const formatPKR = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
    notation: "compact",
  }).format(Number(value || 0));

function PerformanceRing({
  title,
  value,
  percentage,
  color,
  glow,
  icon: Icon,
  formatter = (number) => number.toLocaleString(),
}) {
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(100, Math.max(0, percentage || 0));
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-white/[.025] p-5 transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[.045]">
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-[.07] blur-3xl transition group-hover:opacity-20"
        style={{ background: glow }}
      />

      <div className="relative flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-zinc-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">
            {formatter(value)}
          </p>
        </div>

        <span
          className="grid h-9 w-9 place-items-center rounded-xl border"
          style={{
            color,
            borderColor: `${color}35`,
            backgroundColor: `${color}12`,
          }}
        >
          <Icon size={17} />
        </span>
      </div>

      <div className="relative mt-6 flex flex-col items-center">
        <div className="relative h-[132px] w-[132px]">
          <svg
            viewBox="0 0 110 110"
            className="h-full w-full -rotate-90 overflow-visible"
          >
            <circle
              cx="55"
              cy="55"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,.07)"
              strokeWidth="8"
            />

            <circle
              cx="55"
              cy="55"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                filter: `drop-shadow(0 0 7px ${glow})`,
                transition: "stroke-dashoffset 1.2s ease-in-out",
              }}
            />

            <circle
              cx="55"
              cy="55"
              r="32"
              fill="none"
              stroke="rgba(255,255,255,.035)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold text-white">
              {Math.round(progress)}%
            </span>
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-[.15em] text-zinc-500">
              Active
            </span>
          </div>
        </div>

        <div className="mt-4 flex w-full items-center justify-between border-t border-white/[.07] pt-3">
          <span className="text-[10px] text-zinc-500">
            Active periods
          </span>
          <span className="text-xs font-semibold" style={{ color }}>
            {Math.round(progress)}%
          </span>
        </div>
      </div>
    </div>
  );
}

/* Animated luxury house hero */
function BuildingVisual() {
  return (
    <section className="house-hero group relative isolate h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#050807] shadow-2xl">
      <style>{`
        @keyframes houseFloat {
          0%, 100% {
            transform: scale(1.06) translateY(0) rotateX(0deg);
          }
          50% {
            transform: scale(1.13) translateY(-7px) rotateX(1deg);
          }
        }

        @keyframes houseGlow {
          0%, 100% { opacity: .3; transform: scale(.9); }
          50% { opacity: .8; transform: scale(1.2); }
        }

        @keyframes houseShine {
          0% { transform: translateX(-150%) skewX(-20deg); }
          100% { transform: translateX(300%) skewX(-20deg); }
        }

        @keyframes houseText {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .house-image {
          animation: houseFloat 9s ease-in-out infinite;
          transform-origin: center;
          will-change: transform;
        }

        .house-glow {
          animation: houseGlow 5s ease-in-out infinite;
        }

        .house-shine {
          animation: houseShine 10s ease-in-out infinite;
        }

        .house-content {
          animation: houseText 1.2s ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .house-image, .house-glow, .house-shine, .house-content {
            animation: none;
          }
        }

        .house-hero:hover .house-image {
          transform: scale(1.16) rotateY(-3deg) rotateX(2deg);
        }

        @media (min-width: 640px) {
          .house-hero {
            height: 350px;
          }
        }

        @media (min-width: 1024px) {
          .house-hero {
            height: 390px;
          }
        }
      `}</style>

      <img
        src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=2000&q=90"
        alt="Premium modern luxury house"
        className="house-image absolute inset-0 h-full w-full object-cover object-center brightness-[0.65] contrast-[1.15] saturate-[0.7] transition-all duration-1000"
      />

      <div className="absolute inset-0 bg-gradient-to-r from-[#050907]/95 via-[#050907]/65 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050907]/90 via-transparent to-[#050907]/30" />

      <div className="house-glow absolute -right-10 top-5 h-64 w-64 rounded-full bg-lime/20 blur-[100px]" />
      <div className="absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-cyan-400/10 blur-[90px]" />

      <div className="house-shine absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

      <div className="absolute left-5 top-5 z-10 flex items-center gap-2 rounded-full border border-lime/30 bg-black/50 px-4 py-2 text-[10px] font-bold uppercase tracking-[.2em] text-lime backdrop-blur-xl sm:left-8 sm:top-7">
        <span className="h-2 w-2 animate-pulse rounded-full bg-lime shadow-[0_0_12px_#c8f542]" />
        EstateFlow / Luxury Living
      </div>

      <div className="house-content absolute bottom-7 left-5 z-10 max-w-xl sm:bottom-10 sm:left-10">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[.3em] text-lime sm:text-xs">
          Your premium real estate workspace
        </p>

        <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
          Discover Luxury.
          <span className="mt-1 block text-lime">
            Manage Every Deal.
          </span>
        </h2>

        <p className="mt-4 max-w-md text-xs leading-6 text-zinc-300 sm:text-sm">
          One intelligent workspace for properties, clients,
          appointments and real estate opportunities.
        </p>

        <div className="mt-5 flex items-center gap-3">
          <span className="h-[2px] w-12 bg-lime shadow-[0_0_10px_#c8f542]" />
          <span className="text-[10px] font-semibold uppercase tracking-[.2em] text-zinc-300">
            Real Estate, Refined
          </span>
        </div>
      </div>

      <div className="absolute bottom-8 right-8 z-10 hidden rounded-xl border border-white/15 bg-black/40 px-5 py-3 text-right backdrop-blur-xl sm:block">
        <p className="text-[9px] uppercase tracking-[.2em] text-zinc-400">
          Powered by
        </p>
        <p className="mt-1 text-sm font-bold text-white">
          EstateFlow <span className="text-lime">AI</span>
        </p>
      </div>
    </section>
  );
}

const quickActions = [
  {
    label: "Add property",
    detail: "Create a new listing",
    to: "/properties",
    icon: Building2,
  },
  {
    label: "Add lead",
    detail: "Save a potential buyer",
    to: "/leads",
    icon: Users,
  },
  {
    label: "Schedule visit",
    detail: "Arrange a property viewing",
    to: "/appointments",
    icon: CalendarDays,
  },
];

export default function Dashboard() {
  const { user } = useAuth();

  const [apiStatus, setApiStatus] = useState("checking");
  const [summary, setSummary] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState("6m");
  const [analyticsError, setAnalyticsError] = useState(false);

  useEffect(() => {
    let active = true;

    const loadAnalytics = async () => {
      try {
        const analytics = await fetchAnalytics({
          period: selectedPeriod,
        });

        if (!active) return;

        setSummary(analytics.summary);
        setPerformance(analytics.performance?.data || []);
        setAnalyticsError(false);
      } catch (error) {
        console.error("Dashboard analytics error:", error);
        if (active) {
          setAnalyticsError(true);
          setApiStatus("error");
        }
      }
    };

    const checkHealth = async () => {
      try {
        await fetchHealth();
        if (active) setApiStatus("ok");
      } catch (error) {
        console.error("Backend health error:", error);
        if (active) setApiStatus("error");
      }
    };

    loadAnalytics();
    checkHealth();

    const refreshInterval = setInterval(loadAnalytics, 10000);
    const handleWindowFocus = () => loadAnalytics();

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      active = false;
      clearInterval(refreshInterval);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [selectedPeriod]);

  const stats = [
    {
      label: "Total Properties",
      value: summary?.properties_total ?? "…",
      note: "Live properties in database",
      icon: Building2,
      tone: "lime",
    },
    {
      label: "Active Leads",
      value: summary?.leads_active ?? "…",
      note: "New, contacted & qualified",
      icon: Users,
      tone: "cyan",
    },
    {
      label: "Deals in Progress",
      value: summary?.deals_in_progress ?? "…",
      note: "Excludes won and lost deals",
      icon: CircleDollarSign,
      tone: "ember",
    },
    {
      label: "Upcoming Visits",
      value: summary?.appointments_upcoming ?? "…",
      note: "Scheduled future appointments",
      icon: CalendarDays,
      tone: "lime",
    },
  ];

  const totalRevenue = performance.reduce(
    (total, item) => total + Number(item.revenue || 0),
    0
  );

  const totalDeals = performance.reduce(
    (total, item) => total + Number(item.deals || 0),
    0
  );

  const totalLeads = performance.reduce(
    (total, item) => total + Number(item.leads || 0),
    0
  );

  const activeRevenuePeriods = performance.filter(
    (item) => Number(item.revenue || 0) > 0
  ).length;

  const activeDealPeriods = performance.filter(
    (item) => Number(item.deals || 0) > 0
  ).length;

  const activeLeadPeriods = performance.filter(
    (item) => Number(item.leads || 0) > 0
  ).length;

  const periodCount = performance.length || 1;

  const revenuePercentage = (activeRevenuePeriods / periodCount) * 100;
  const dealsPercentage = (activeDealPeriods / periodCount) * 100;
  const leadsPercentage = (activeLeadPeriods / periodCount) * 100;

  const hasPerformanceData = performance.some(
    (item) =>
      Number(item.revenue) > 0 ||
      Number(item.deals) > 0 ||
      Number(item.leads) > 0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${
          user?.full_name?.split(" ")[0] || "there"
        }`}
        description="Here’s your real estate workspace at a glance. Live business metrics from your EstateFlow database."
        action={
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 rounded-xl bg-lime px-4 py-3 text-sm font-bold text-ink-950 shadow-glow transition hover:-translate-y-0.5 hover:bg-lime-soft"
          >
            <Plus size={17} />
            Add property
          </Link>
        }
      />

      <BuildingVisual />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span
            className={`h-2 w-2 rounded-full ${
              apiStatus === "ok"
                ? "bg-lime shadow-[0_0_10px_#c8f542]"
                : apiStatus === "error"
                  ? "bg-ember"
                  : "animate-pulse bg-zinc-500"
            }`}
          />
          {apiStatus === "ok"
            ? "API and database connected"
            : apiStatus === "error"
              ? "Backend connection unavailable"
              : "Checking system connection…"}
        </div>

        <span className="text-[10px] font-semibold uppercase tracking-[.18em] text-zinc-500">
          Workspace overview
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, note, icon: Icon, tone }) => (
          <GlassCard key={label} interactive className="relative overflow-hidden">
            <div className="absolute -right-5 -top-6 h-24 w-24 rounded-full bg-white/[.025] blur-2xl" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-zinc-400">{label}</p>
                <p className="mt-3 text-3xl font-bold tracking-tight text-white">
                  {value}
                </p>
              </div>

              <span
                className={`grid h-10 w-10 place-items-center rounded-xl border ${
                  tone === "cyan"
                    ? "border-cyan/20 bg-cyan/10 text-cyan"
                    : tone === "ember"
                      ? "border-ember/20 bg-ember/10 text-ember"
                      : "border-lime/20 bg-lime/10 text-lime"
                }`}
              >
                <Icon size={19} />
              </span>
            </div>

            <p className="mt-4 text-[11px] text-zinc-500">{note}</p>
          </GlassCard>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <GlassCard className="min-w-0">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-zinc-500">
                Performance
              </p>
              <h2 className="mt-1 text-2xl normal-case tracking-normal">
                Revenue overview
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Business activity across your selected period
              </p>
            </div>

            <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[.03] p-1">
              {periods.map((period) => (
                <button
                  key={period.value}
                  type="button"
                  onClick={() => setSelectedPeriod(period.value)}
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition ${
                    selectedPeriod === period.value
                      ? "bg-lime text-[#10150d]"
                      : "text-zinc-400 hover:bg-white/[.06] hover:text-white"
                  }`}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>

          {analyticsError ? (
            <div className="grid min-h-[300px] place-items-center text-center">
              <div>
                <p className="text-sm font-semibold text-ember">
                  Performance data unavailable
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Check the backend analytics endpoint.
                </p>
              </div>
            </div>
          ) : performance.length === 0 ? (
            <div className="grid min-h-[300px] place-items-center text-center">
              <div>
                <p className="text-sm font-semibold text-zinc-300">
                  No performance data available
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Data will appear here when leads and deals are added.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <PerformanceRing
                  title="Total Revenue"
                  value={totalRevenue}
                  percentage={revenuePercentage}
                  color="#c8f542"
                  glow="#c8f542"
                  icon={CircleDollarSign}
                  formatter={formatPKR}
                />

                <PerformanceRing
                  title="Total Deals"
                  value={totalDeals}
                  percentage={dealsPercentage}
                  color="#22d3ee"
                  glow="#22d3ee"
                  icon={Building2}
                />

                <PerformanceRing
                  title="Total Leads"
                  value={totalLeads}
                  percentage={leadsPercentage}
                  color="#fb923c"
                  glow="#fb923c"
                  icon={Users}
                />
              </div>

              {!hasPerformanceData && (
                <p className="mt-5 text-center text-xs text-zinc-500">
                  No revenue, deals or leads recorded in this period yet.
                </p>
              )}
            </>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.07] pt-3 text-[11px] text-zinc-500">
            <span>Revenue is calculated from won deals.</span>
            <span>Automatically refreshes every 10 seconds.</span>
          </div>
        </GlassCard>

        <GlassCard>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-zinc-500">
                Get started
              </p>
              <h2 className="mt-1 text-xl normal-case tracking-normal">
                Quick actions
              </h2>
            </div>
            <Sparkles className="text-lime" size={19} />
          </div>

          <div className="space-y-2">
            {quickActions.map(({ label, detail, to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.025] p-3 transition hover:border-lime/30 hover:bg-lime/[.05]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/[.06] text-zinc-300 group-hover:bg-lime/10 group-hover:text-lime">
                  <Icon size={17} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-zinc-200">
                    {label}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-zinc-500">
                    {detail}
                  </span>
                </span>

                <ArrowUpRight
                  size={16}
                  className="text-zinc-600 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lime"
                />
              </Link>
            ))}
          </div>
        </GlassCard>
      </div>

      <GlassCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-zinc-500">
              Your workspace
            </p>
            <h2 className="mt-1 text-xl normal-case tracking-normal">
              Your business at a glance
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Dashboard statistics are fetched from your database and refresh
              automatically every 10 seconds.
            </p>
          </div>

          <Link
            to="/leads"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-lime/40 hover:text-lime"
          >
            <Search size={15} />
            Open leads
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
