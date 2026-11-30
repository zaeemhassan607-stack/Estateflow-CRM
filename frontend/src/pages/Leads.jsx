import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit3, Filter, Mail, MapPin, Phone, Plus, Search, Trash2, UserRound, Users, X } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { createLead, deleteLead, fetchLeads, updateLead } from "../api/leads";
import { getErrorMessage } from "../api/client";

const EMPTY = { full_name: "", email: "", phone: "", city: "Sargodha", interest: "", budget: "", source: "other", status: "new", notes: "" };
const STATUSES = ["new", "contacted", "qualified", "lost", "converted"];
const SOURCES = ["website", "whatsapp", "phone", "property_portal", "referral", "walk_in", "other"];
const statusStyle = { new: "bg-cyan/10 text-cyan border-cyan/20", contacted: "bg-ember/10 text-ember border-ember/20", qualified: "bg-lime/10 text-lime border-lime/20", lost: "bg-red-500/10 text-red-300 border-red-400/20", converted: "bg-violet-500/10 text-violet-300 border-violet-400/20" };
const money = (v) => v ? new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(Number(v)) : "Not specified";
const pretty = (v) => v.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

function Field({ label, children }) { return <label className="block"><span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>{children}</label>; }
function SelectField({ label, value, onChange, children }) { return <Field label={label}><select className="input" value={value} onChange={onChange}>{children}</select></Field>; }

function LeadForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial ? { ...initial, budget: initial.budget ?? "", email: initial.email ?? "", city: initial.city ?? "", interest: initial.interest ?? "", notes: initial.notes ?? "" } : EMPTY);
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const change = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault(); setSaving(true); setError("");
    const payload = { ...form, email: form.email.trim() || null, city: form.city.trim() || null, interest: form.interest.trim() || null, notes: form.notes.trim() || null, budget: form.budget === "" ? null : Number(form.budget) };
    try { if (initial?.id) await updateLead(initial.id, payload); else await createLead(payload); onSaved(); }
    catch (err) { setError(getErrorMessage(err, "Could not save lead.")); }
    finally { setSaving(false); }
  }
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="mx-auto my-5 max-w-3xl rounded-2xl border border-white/10 bg-ink-900 p-5 shadow-2xl sm:p-7">
      <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-lime">Lead workspace</p><h2 className="mt-1 text-2xl">{initial ? "Edit lead" : "Add new lead"}</h2></div><button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X size={20}/></button></div>
      <form onSubmit={submit} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2">
        <Input id="full_name" name="full_name" label="Full name" required minLength={2} value={form.full_name} onChange={change}/>
        <Input id="phone" name="phone" label="Phone number" required minLength={7} placeholder="03xx-xxxxxxx" value={form.phone} onChange={change}/>
        <Input id="email" name="email" type="email" label="Email (optional)" value={form.email} onChange={change}/>
        <Input id="city" name="city" label="City" value={form.city} onChange={change}/>
        <Input id="interest" name="interest" label="Interested property" placeholder="10 Marla house, plot..." value={form.interest} onChange={change}/>
        <Input id="budget" name="budget" type="number" min="1" label="Budget (PKR)" placeholder="15000000" value={form.budget} onChange={change}/>
        <SelectField label="Lead source" value={form.source} onChange={(e) => setForm((o) => ({ ...o, source: e.target.value }))}>{SOURCES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</SelectField>
        <SelectField label="Status" value={form.status} onChange={(e) => setForm((o) => ({ ...o, status: e.target.value }))}>{STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</SelectField>
        <div className="sm:col-span-2"><Field label="Notes"><textarea name="notes" rows="3" maxLength="3000" className="input resize-y" placeholder="Requirement, preferred location, follow-up details..." value={form.notes} onChange={change}/></Field></div>
      </div>{error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <div className="flex justify-end gap-3 border-t border-white/10 pt-4"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{initial ? "Save changes" : "Create lead"}</Button></div></form>
    </div>
  </div>;
}

function LeadRow({ lead, onEdit, onDelete }) {
  return <tr className="border-t border-white/5 hover:bg-white/[.025]">
    <td className="px-4 py-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime/10 text-lime"><UserRound size={17}/></span><div><p className="font-semibold text-white">{lead.full_name}</p><p className="text-xs text-zinc-500">{lead.interest || "General enquiry"}</p></div></div></td>
    <td className="px-4 py-4"><p className="flex items-center gap-2 text-sm text-zinc-300"><Phone size={13} className="text-cyan"/>{lead.phone}</p>{lead.email && <p className="mt-1 flex items-center gap-2 text-xs text-zinc-500"><Mail size={12}/>{lead.email}</p>}</td>
    <td className="px-4 py-4"><span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-300">{pretty(lead.source)}</span></td>
    <td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle[lead.status] || ""}`}>{pretty(lead.status)}</span></td>
    <td className="px-4 py-4 text-sm text-zinc-300">{money(lead.budget)}</td>
    <td className="px-4 py-4"><p className="flex items-center gap-1 text-sm text-zinc-400"><MapPin size={13}/>{lead.city || "—"}</p></td>
    <td className="px-4 py-4"><div className="flex justify-end gap-2"><button title="Edit lead" onClick={() => onEdit(lead)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-lime/30 hover:text-lime"><Edit3 size={14}/></button><button title="Delete lead" onClick={() => onDelete(lead)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-red-400/30 hover:text-red-300"><Trash2 size={14}/></button></div></td>
  </tr>;
}

export default function Leads() {
  const [leads, setLeads] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [filters, setFilters] = useState({ search: "", status: "", source: "" }); const [modal, setModal] = useState(null); const [notice, setNotice] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { setLeads(await fetchLeads(filters)); } catch (err) { setError(getErrorMessage(err, "Could not load leads.")); } finally { setLoading(false); } }, [filters]);
  useEffect(() => { load(); }, [load]);
  const stats = useMemo(() => ({ total: leads.length, fresh: leads.filter((l) => l.status === "new").length, qualified: leads.filter((l) => l.status === "qualified").length, converted: leads.filter((l) => l.status === "converted").length }), [leads]);
  async function remove(lead) { if (!window.confirm(`Delete lead "${lead.full_name}"? This cannot be undone.`)) return; try { await deleteLead(lead.id); setNotice("Lead deleted successfully."); load(); } catch (err) { setError(getErrorMessage(err, "Could not delete lead.")); } }
  async function saved() { setModal(null); setNotice("Lead saved successfully."); await load(); }
  return <div className="space-y-6">
    <PageHeader title="Leads" description="Capture enquiries, understand buyer requirements and move prospects forward." action={<Button onClick={() => setModal({ mode: "create" })}><Plus size={17}/>Add lead</Button>}/>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["All leads", stats.total, Users, "text-cyan bg-cyan/10"],["New enquiries", stats.fresh, Plus, "text-lime bg-lime/10"],["Qualified", stats.qualified, Filter, "text-ember bg-ember/10"],["Converted", stats.converted, UserRound, "text-violet-300 bg-violet-500/10"]].map(([label,value,Icon,style]) => <GlassCard key={label} className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${style}`}><Icon size={19}/></span><div><p className="text-xs text-zinc-400">{label}</p><p className="text-2xl font-bold text-white">{value}</p></div></GlassCard>)}</div>
    <GlassCard><div className="flex flex-col gap-3 lg:flex-row"><div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input className="input pl-10" placeholder="Search name, phone, email or city..." value={filters.search} onChange={(e) => setFilters((o) => ({ ...o, search: e.target.value }))}/></div><select className="input lg:max-w-48" value={filters.status} onChange={(e) => setFilters((o) => ({ ...o, status: e.target.value }))}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select><select className="input lg:max-w-52" value={filters.source} onChange={(e) => setFilters((o) => ({ ...o, source: e.target.value }))}><option value="">All sources</option>{SOURCES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></div>
      {notice && <p className="mt-3 text-sm text-lime">{notice}</p>}{error && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead><tr className="text-[10px] uppercase tracking-[.15em] text-zinc-500"><th className="px-4 pb-3">Lead</th><th className="px-4 pb-3">Contact</th><th className="px-4 pb-3">Source</th><th className="px-4 pb-3">Status</th><th className="px-4 pb-3">Budget</th><th className="px-4 pb-3">City</th><th className="px-4 pb-3 text-right">Actions</th></tr></thead><tbody>{loading ? <tr><td colSpan="7" className="px-4 py-12 text-center text-sm text-zinc-400">Loading leads...</td></tr> : leads.length ? leads.map((lead) => <LeadRow key={lead.id} lead={lead} onEdit={(item) => setModal(item)} onDelete={remove}/>) : <tr><td colSpan="7" className="px-4 py-12 text-center"><p className="font-medium text-white">No leads found</p><p className="mt-1 text-sm text-zinc-500">Add your first enquiry to get started.</p></td></tr>}</tbody></table></div>
    </GlassCard>
    {modal && <LeadForm initial={modal.id ? modal : null} onClose={() => setModal(null)} onSaved={saved}/>}
  </div>;
}
