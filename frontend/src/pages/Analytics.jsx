import { useEffect, useMemo, useState } from "react";
import { Activity, Building2, CalendarDays, CheckCircle2, CircleDollarSign, Users, AlertTriangle, RefreshCw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import { fetchAnalytics } from "../api/analytics";
import { getErrorMessage } from "../api/client";

const COLORS = ["#c8f542", "#2dd4ee", "#ff8a3d", "#a78bfa", "#fb7185", "#60a5fa"];
const money = (value) => `PKR ${Number(value || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;

function Metric({ label, value, note, icon: Icon, tone = "lime" }) {
  const color = tone === "cyan" ? "text-cyan bg-cyan/10 border-cyan/20" : tone === "ember" ? "text-ember bg-ember/10 border-ember/20" : tone === "red" ? "text-red-300 bg-red-400/10 border-red-400/20" : "text-lime bg-lime/10 border-lime/20";
  return <GlassCard><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-zinc-400">{label}</p><p className="mt-3 text-2xl font-bold text-white">{value}</p><p className="mt-2 text-[11px] text-zinc-500">{note}</p></div><span className={`grid h-10 w-10 place-items-center rounded-xl border ${color}`}><Icon size={19}/></span></div></GlassCard>;
}

function EmptyChart() { return <div className="grid h-full place-items-center text-sm text-zinc-500">No records for this period yet.</div>; }

export default function Analytics() {
  const [data, setData] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const summary = data?.summary;
  const hasLeadStatus = (data?.leads_by_status?.length || 0) > 0;

  async function load(filters = { start_date: startDate, end_date: endDate }) {
    setLoading(true); setError("");
    try { setData(await fetchAnalytics(filters)); }
    catch (err) { setError(getErrorMessage(err, "Could not load analytics.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const metrics = useMemo(() => summary ? [
    { label: "Total Properties", value: summary.properties_total, note: `${summary.properties_available} currently available`, icon: Building2, tone: "lime" },
    { label: "Total Leads", value: summary.leads_total, note: `${summary.leads_converted} converted · ${summary.lead_conversion_rate}% conversion`, icon: Users, tone: "cyan" },
    { label: "Pipeline Value", value: money(summary.pipeline_value), note: `${summary.deals_total} total deals`, icon: CircleDollarSign, tone: "ember" },
    { label: "Won Deal Value", value: money(summary.won_value), note: "Value of won deals", icon: CheckCircle2, tone: "lime" },
    { label: "Tasks Completed", value: summary.tasks_completed, note: `${summary.tasks_total} total tasks`, icon: Activity, tone: "cyan" },
    { label: "Overdue Tasks", value: summary.tasks_overdue, note: "Open tasks past due date", icon: AlertTriangle, tone: "red" },
    { label: "Upcoming Appointments", value: summary.appointments_upcoming, note: `${summary.appointments_total} total appointments`, icon: CalendarDays, tone: "ember" },
  ] : [], [summary]);

  return <div className="space-y-6">
    <PageHeader title="Analytics & Reports" description="Live business performance calculated from your EstateFlow database." action={<button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.05] px-4 py-3 text-sm font-semibold text-zinc-200 hover:border-lime/30"><RefreshCw size={16}/> Refresh</button>}/>
    <GlassCard>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-zinc-400">From date<input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="input mt-2 block min-w-[175px]"/></label>
        <label className="text-xs text-zinc-400">To date<input type="date" value={endDate} min={startDate || undefined} onChange={e=>setEndDate(e.target.value)} className="input mt-2 block min-w-[175px]"/></label>
        <button onClick={load} disabled={loading} className="rounded-xl bg-lime px-5 py-3 text-sm font-bold text-ink-950 disabled:opacity-50">Apply filters</button>
        <button onClick={()=>{setStartDate("");setEndDate("");load({});}} className="rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-300 hover:bg-white/5">Clear</button>
        <span className="ml-auto text-[11px] text-zinc-500">Date filters use record creation date. Overdue and upcoming counts are current.</span>
      </div>
    </GlassCard>
    {error && <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">{error}</div>}
    {loading && !data ? <GlassCard><p className="py-12 text-center text-zinc-400">Loading live reports…</p></GlassCard> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(item=><Metric key={item.label} {...item}/>)}</div>
      <div className="grid gap-5 xl:grid-cols-2">
        <GlassCard><div className="mb-5"><p className="text-xs uppercase tracking-[.16em] text-zinc-500">Lead performance</p><h2 className="mt-1 text-xl normal-case tracking-normal">Leads by status</h2></div><div className="h-[270px]">{hasLeadStatus ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.leads_by_status} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={92} innerRadius={55} paddingAngle={3}>{data.leads_by_status.map((entry,index)=><Cell key={entry.name} fill={COLORS[index%COLORS.length]}/>)}</Pie><Tooltip contentStyle={{background:"#111614",border:"1px solid rgba(255,255,255,.12)",borderRadius:12}}/><text x="50%" y="48%" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="700">{summary?.leads_total || 0}</text><text x="50%" y="56%" textAnchor="middle" fill="#a1a1aa" fontSize="11">TOTAL LEADS</text></PieChart></ResponsiveContainer> : <EmptyChart/>}</div></GlassCard>
        <GlassCard><div className="mb-5"><p className="text-xs uppercase tracking-[.16em] text-zinc-500">Lead acquisition</p><h2 className="mt-1 text-xl normal-case tracking-normal">Leads by source</h2></div><div className="h-[270px]">{data?.leads_by_source?.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.leads_by_source} margin={{top:8,right:8,left:-18,bottom:5}}><CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false}/><XAxis dataKey="name" tick={{fill:"#a1a1aa",fontSize:10}} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{fill:"#71717a",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#111614",border:"1px solid rgba(255,255,255,.12)",borderRadius:12}}/><Bar dataKey="count" fill="#2dd4ee" radius={[7,7,0,0]}/></BarChart></ResponsiveContainer> : <EmptyChart/>}</div></GlassCard>
        <GlassCard><div className="mb-5"><p className="text-xs uppercase tracking-[.16em] text-zinc-500">Sales pipeline</p><h2 className="mt-1 text-xl normal-case tracking-normal">Deals by stage</h2></div><div className="h-[270px]">{data?.deals_by_stage?.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.deals_by_stage} margin={{top:8,right:8,left:-10,bottom:5}}><CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false}/><XAxis dataKey="name" tick={{fill:"#a1a1aa",fontSize:10}} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{fill:"#71717a",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip formatter={(value,name)=>name==="value"?money(value):value} contentStyle={{background:"#111614",border:"1px solid rgba(255,255,255,.12)",borderRadius:12}}/><Bar dataKey="count" name="Deals" fill="#c8f542" radius={[7,7,0,0]}/></BarChart></ResponsiveContainer> : <EmptyChart/>}</div></GlassCard>
        <GlassCard><div className="mb-5"><p className="text-xs uppercase tracking-[.16em] text-zinc-500">Team activity</p><h2 className="mt-1 text-xl normal-case tracking-normal">Leads by agent</h2></div><div className="h-[270px]">{data?.leads_by_agent?.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.leads_by_agent} layout="vertical" margin={{top:5,right:12,left:8,bottom:5}}><CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false}/><XAxis type="number" allowDecimals={false} tick={{fill:"#71717a",fontSize:10}} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={100} tick={{fill:"#a1a1aa",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#111614",border:"1px solid rgba(255,255,255,.12)",borderRadius:12}}/><Bar dataKey="leads" fill="#ff8a3d" radius={[0,7,7,0]}/></BarChart></ResponsiveContainer> : <EmptyChart/>}</div></GlassCard>
      </div>
    </>}
  </div>;
}
