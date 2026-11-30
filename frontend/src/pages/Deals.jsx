import { useCallback, useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, CalendarDays, ChevronDown, CircleDollarSign, Edit3, Plus, Search, Trash2, X } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { fetchDeals, createDeal, updateDeal, moveDeal, deleteDeal } from "../api/deals";
import { fetchLeads } from "../api/leads";
import { fetchProperties } from "../api/properties";
import { getErrorMessage } from "../api/client";

const STAGES = ["qualification", "viewing", "offer", "negotiation", "won", "lost"];
const LABELS = { qualification: "Qualification", viewing: "Viewing", offer: "Offer", negotiation: "Negotiation", won: "Won", lost: "Lost" };
const COLORS = { qualification: "border-cyan/30", viewing: "border-sky-400/30", offer: "border-ember/30", negotiation: "border-violet-400/30", won: "border-lime/40", lost: "border-red-400/30" };
const EMPTY = { title: "", lead_id: "", property_id: "", value: "", stage: "qualification", expected_close_date: "", notes: "" };
const money = (v) => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(Number(v || 0));
const pretty = (v) => String(v || "").replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
function Field({ label, children }) { return <label className="block"><span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>{children}</label>; }

function DealForm({ initial, leads, properties, onClose, onSaved }) {
  const [form, setForm] = useState(initial ? { ...initial, lead_id: String(initial.lead_id), property_id: initial.property_id ? String(initial.property_id) : "", value: String(initial.value), expected_close_date: initial.expected_close_date || "", notes: initial.notes || "" } : EMPTY);
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const change = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  async function submit(e) { e.preventDefault(); setSaving(true); setError("");
    const payload = { ...form, lead_id: Number(form.lead_id), property_id: form.property_id ? Number(form.property_id) : null, value: Number(form.value), expected_close_date: form.expected_close_date || null, notes: form.notes.trim() || null };
    try { if (initial?.id) await updateDeal(initial.id, payload); else await createDeal(payload); onSaved(); }
    catch (err) { setError(getErrorMessage(err, "Could not save deal.")); } finally { setSaving(false); }
  }
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="mx-auto my-5 max-w-2xl rounded-2xl border border-white/10 bg-ink-900 p-5 shadow-2xl sm:p-7">
      <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-lime">Sales pipeline</p><h2 className="mt-1 text-2xl">{initial ? "Edit deal" : "Create deal"}</h2></div><button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X size={20}/></button></div>
      <form onSubmit={submit} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2">
        <Input id="title" name="title" label="Deal title" required minLength={2} value={form.title} onChange={change}/>
        <Input id="value" name="value" type="number" min="1" label="Deal value (PKR)" required value={form.value} onChange={change}/>
        <Field label="Linked lead"><select required name="lead_id" className="input" value={form.lead_id} onChange={change}><option value="">Select lead</option>{leads.map((l) => <option key={l.id} value={l.id}>{l.full_name} — {l.phone}</option>)}</select></Field>
        <Field label="Linked property (optional)"><select name="property_id" className="input" value={form.property_id} onChange={change}><option value="">No property selected</option>{properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>
        <Field label="Pipeline stage"><select name="stage" className="input" value={form.stage} onChange={change}>{STAGES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}</select></Field>
        <Input id="expected_close_date" name="expected_close_date" type="date" label="Expected close date" value={form.expected_close_date} onChange={change}/>
        <div className="sm:col-span-2"><Field label="Notes"><textarea name="notes" rows="3" maxLength="3000" className="input resize-y" value={form.notes} onChange={change} placeholder="Offer details, viewing feedback, next steps…"/></Field></div>
      </div>{error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}<div className="flex justify-end gap-3 border-t border-white/10 pt-4"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{initial ? "Save changes" : "Create deal"}</Button></div></form>
    </div>
  </div>;
}

export default function Deals() {
  const [deals, setDeals] = useState([]); const [leads, setLeads] = useState([]); const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [search, setSearch] = useState(""); const [modal, setModal] = useState(null); const [notice, setNotice] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { const [d,l,p] = await Promise.all([fetchDeals({ search }), fetchLeads(), fetchProperties()]); setDeals(d); setLeads(l); setProperties(p); } catch (err) { setError(getErrorMessage(err, "Could not load deals.")); } finally { setLoading(false); } }, [search]);
  useEffect(() => { load(); }, [load]);
  const leadMap = useMemo(() => Object.fromEntries(leads.map((l) => [l.id, l])), [leads]);
  const totals = useMemo(() => ({ count: deals.length, value: deals.reduce((sum,d) => sum + Number(d.value || 0),0), won: deals.filter((d) => d.stage === "won").reduce((sum,d) => sum + Number(d.value || 0),0) }), [deals]);
  async function changeStage(deal, stage) { try { await moveDeal(deal.id, stage); setNotice(`Deal moved to ${LABELS[stage]}.`); await load(); } catch (err) { setError(getErrorMessage(err, "Could not move deal.")); } }
  async function remove(deal) { if (!window.confirm(`Delete deal "${deal.title}"?`)) return; try { await deleteDeal(deal.id); setNotice("Deal deleted."); await load(); } catch (err) { setError(getErrorMessage(err, "Could not delete deal.")); } }
  async function saved() { setModal(null); setNotice("Deal saved successfully."); await load(); }
  return <div className="space-y-6">
    <PageHeader title="Deals Pipeline" description="Track property transactions from qualification to closing." action={<Button onClick={() => setModal({ mode: "create" })}><Plus size={17}/>Add deal</Button>}/>
    <div className="grid gap-3 sm:grid-cols-3">{[["Active deals", totals.count, BriefcaseBusiness, "text-cyan bg-cyan/10"],["Pipeline value", money(totals.value), CircleDollarSign, "text-ember bg-ember/10"],["Won value", money(totals.won), CalendarDays, "text-lime bg-lime/10"]].map(([label,value,Icon,style]) => <GlassCard key={label} className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${style}`}><Icon size={19}/></span><div><p className="text-xs text-zinc-400">{label}</p><p className="text-xl font-bold text-white">{value}</p></div></GlassCard>)}</div>
    <GlassCard><div className="relative max-w-xl"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input className="input pl-10" placeholder="Search deal title…" value={search} onChange={(e) => setSearch(e.target.value)}/></div></GlassCard>
    {notice && <p className="text-sm text-lime">{notice}</p>}{error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    {loading ? <GlassCard><p className="py-8 text-center text-zinc-400">Loading pipeline…</p></GlassCard> : <div className="grid gap-4 xl:grid-cols-3 2xl:grid-cols-6">{STAGES.map((stage) => { const items = deals.filter((d) => d.stage === stage); const subtotal = items.reduce((sum,d) => sum + Number(d.value || 0),0); return <section key={stage} className={`min-w-0 rounded-2xl border ${COLORS[stage]} bg-white/[.025] p-3`}><div className="mb-3 flex items-center justify-between gap-2"><div><h3 className="text-sm font-bold text-white">{LABELS[stage]}</h3><p className="text-xs text-zinc-500">{items.length} deals · {money(subtotal)}</p></div><span className="rounded-lg bg-white/5 px-2 py-1 text-xs text-zinc-300">{items.length}</span></div><div className="space-y-3">{items.map((deal) => <article key={deal.id} className="rounded-xl border border-white/10 bg-ink-900/90 p-3 shadow-lg"><div className="flex items-start justify-between gap-2"><h4 className="text-sm font-semibold text-white">{deal.title}</h4><button title="Edit deal" onClick={() => setModal(deal)} className="rounded-md p-1 text-zinc-400 hover:text-lime"><Edit3 size={14}/></button></div><p className="mt-1 text-xs text-zinc-500">{leadMap[deal.lead_id]?.full_name || `Lead #${deal.lead_id}`}</p><p className="mt-3 text-base font-bold text-lime">{money(deal.value)}</p>{deal.expected_close_date && <p className="mt-2 flex items-center gap-1 text-[11px] text-zinc-500"><CalendarDays size={12}/>{deal.expected_close_date}</p>}<div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2"><select aria-label={`Move ${deal.title}`} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-ink-800 px-2 py-1.5 text-[11px] text-zinc-300" value={deal.stage} onChange={(e) => changeStage(deal,e.target.value)}><option value={deal.stage}>Move to…</option>{STAGES.filter((s) => s !== deal.stage).map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}</select><button title="Delete deal" onClick={() => remove(deal)} className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:text-red-300"><Trash2 size={13}/></button></div></article>)}{items.length === 0 && <p className="rounded-xl border border-dashed border-white/10 px-2 py-5 text-center text-xs text-zinc-600">No deals yet</p>}</div></section>; })}</div>}
    {modal && <DealForm initial={modal.id ? modal : null} leads={leads} properties={properties} onClose={() => setModal(null)} onSaved={saved}/>}
  </div>;
}
