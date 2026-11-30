import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, MapPin, Pencil, Plus, Search, Trash2, UserRound, X, CheckCircle2 } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { fetchAppointments, createAppointment, updateAppointment, updateAppointmentStatus, deleteAppointment } from "../api/appointments";
import { fetchLeads } from "../api/leads";
import { fetchProperties } from "../api/properties";
import { fetchContacts } from "../api/contacts";
import { getErrorMessage } from "../api/client";

const EMPTY = { title: "", appointment_type: "viewing", starts_at: "", ends_at: "", status: "scheduled", location: "", notes: "", lead_id: "", contact_id: "", property_id: "" };
const TYPES = ["viewing", "meeting", "call", "other"];
const STATUSES = ["scheduled", "completed", "cancelled", "no_show"];
const pretty = (value = "") => value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
const localInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 16);
};
const displayDate = (value) => new Date(value).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });

function Field({ label, children }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>{children}</label>;
}

function AppointmentModal({ initial, leads, contacts, properties, onClose, onSaved }) {
  const [form, setForm] = useState(initial ? {
    ...initial, starts_at: localInput(initial.starts_at), ends_at: localInput(initial.ends_at),
    lead_id: initial.lead_id ?? "", contact_id: initial.contact_id ?? "", property_id: initial.property_id ?? "",
    location: initial.location ?? "", notes: initial.notes ?? "",
  } : { ...EMPTY, starts_at: localInput(new Date(Date.now() + 3600000).toISOString()) });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const change = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault(); setSaving(true); setError("");
    const payload = {
      ...form,
      starts_at: new Date(form.starts_at).toISOString(),
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      lead_id: form.lead_id ? Number(form.lead_id) : null,
      contact_id: form.contact_id ? Number(form.contact_id) : null,
      property_id: form.property_id ? Number(form.property_id) : null,
      location: form.location.trim() || null,
      notes: form.notes.trim() || null,
    };
    try {
      if (initial?.id) await updateAppointment(initial.id, payload);
      else await createAppointment(payload);
      await onSaved();
    } catch (err) { setError(getErrorMessage(err, "Could not save appointment.")); }
    finally { setSaving(false); }
  }

  const selectClass = "input";
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="mx-auto my-5 max-w-3xl rounded-2xl border border-white/10 bg-ink-900 p-5 shadow-2xl sm:p-7">
      <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-lime">Schedule manager</p><h2 className="mt-1 text-2xl text-white">{initial ? "Edit appointment" : "Schedule appointment"}</h2></div><button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X size={20}/></button></div>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Input id="title" name="title" label="Appointment title" required minLength={2} value={form.title} onChange={change} placeholder="Property viewing with buyer"/></div>
          <Field label="Type"><select className={selectClass} name="appointment_type" value={form.appointment_type} onChange={change}>{TYPES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select></Field>
          <Field label="Status"><select className={selectClass} name="status" value={form.status} onChange={change}>{STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select></Field>
          <Input id="starts_at" name="starts_at" type="datetime-local" label="Start date & time" required value={form.starts_at} onChange={change}/>
          <Input id="ends_at" name="ends_at" type="datetime-local" label="End date & time (optional)" value={form.ends_at} onChange={change}/>
          <Field label="Related lead (optional)"><select className={selectClass} name="lead_id" value={form.lead_id} onChange={change}><option value="">No linked lead</option>{leads.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></Field>
          <Field label="Related contact (optional)"><select className={selectClass} name="contact_id" value={form.contact_id} onChange={change}><option value="">No linked contact</option>{contacts.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></Field>
          <div className="sm:col-span-2"><Field label="Property (optional)"><select className={selectClass} name="property_id" value={form.property_id} onChange={change}><option value="">No linked property</option>{properties.map((x) => <option key={x.id} value={x.id}>{x.title} — {x.city}</option>)}</select></Field></div>
          <div className="sm:col-span-2"><Input id="location" name="location" label="Meeting / viewing location" value={form.location} onChange={change} placeholder="DHA Lahore, office, or phone call"/></div>
          <div className="sm:col-span-2"><Field label="Notes"><textarea name="notes" rows="3" maxLength="3000" className="input resize-y" value={form.notes} onChange={change} placeholder="Any details for this appointment..."/></Field></div>
        </div>
        {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-white/10 pt-4"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{initial ? "Save changes" : "Create appointment"}</Button></div>
      </form>
    </div>
  </div>;
}

export default function Appointments() {
  const [items, setItems] = useState([]);
  const [leads, setLeads] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setItems(await fetchAppointments({ search, status: filter === "all" ? "" : filter })); }
    catch (err) { setError(getErrorMessage(err, "Could not load appointments.")); }
    finally { setLoading(false); }
  }, [search, filter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    Promise.all([fetchLeads(), fetchContacts(), fetchProperties()])
      .then(([l, c, p]) => { setLeads(l); setContacts(c); setProperties(p); })
      .catch((err) => setError(getErrorMessage(err, "Could not load related records.")));
  }, []);

  const stats = useMemo(() => ({
    total: items.length,
    upcoming: items.filter((x) => x.status === "scheduled" && new Date(x.starts_at) >= new Date()).length,
    completed: items.filter((x) => x.status === "completed").length,
    cancelled: items.filter((x) => x.status === "cancelled").length,
  }), [items]);

  async function saved() { setModal(null); setNotice("Appointment saved."); await load(); }
  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    try { await deleteAppointment(item.id); setNotice("Appointment deleted."); await load(); }
    catch (err) { setError(getErrorMessage(err, "Could not delete appointment.")); }
  }
  async function changeStatus(item, status) {
    try { await updateAppointmentStatus(item.id, status); setNotice(`Appointment marked ${pretty(status).toLowerCase()}.`); await load(); }
    catch (err) { setError(getErrorMessage(err, "Could not update status.")); }
  }

  return <div className="space-y-6">
    <PageHeader title="Appointments" description="Schedule property viewings, client meetings and calls from one place." action={<Button onClick={() => setModal({ mode: "create" })}><Plus size={17}/>Schedule appointment</Button>}/>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["All appointments", stats.total, CalendarDays, "text-cyan bg-cyan/10"], ["Upcoming", stats.upcoming, Clock3, "text-lime bg-lime/10"], ["Completed", stats.completed, CheckCircle2, "text-violet-300 bg-violet-500/10"], ["Cancelled", stats.cancelled, X, "text-ember bg-ember/10"]].map(([label, value, Icon, style]) => <GlassCard key={label} className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${style}`}><Icon size={19}/></span><div><p className="text-xs text-zinc-400">{label}</p><p className="mt-1 text-2xl font-bold text-white">{value}</p></div></GlassCard>)}
    </div>
    <GlassCard className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input className="input pl-9" placeholder="Search title or location..." value={search} onChange={(e) => setSearch(e.target.value)}/></div>
        <select className="input md:max-w-48" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select>
      </div>
      {notice && <p className="text-sm text-lime">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {loading ? <p className="py-12 text-center text-sm text-zinc-400">Loading appointments...</p> : items.length === 0 ? <div className="py-14 text-center"><CalendarDays className="mx-auto mb-3 text-zinc-600" size={32}/><p className="font-semibold text-white">No appointments found</p><p className="mt-1 text-sm text-zinc-500">Schedule your first viewing or meeting.</p></div> :
        <div className="space-y-3">{items.map((item) => {
          const lead = leads.find((x) => x.id === item.lead_id);
          const property = properties.find((x) => x.id === item.property_id);
          const contact = contacts.find((x) => x.id === item.contact_id);
          const statusClass = item.status === "completed" ? "text-lime border-lime/20 bg-lime/10" : item.status === "cancelled" ? "text-red-300 border-red-400/20 bg-red-500/10" : item.status === "no_show" ? "text-ember border-ember/20 bg-ember/10" : "text-cyan border-cyan/20 bg-cyan/10";
          return <div key={item.id} className="flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[.025] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-white">{item.title}</h3><span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusClass}`}>{pretty(item.status)}</span><span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-zinc-400">{pretty(item.appointment_type)}</span></div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400"><span className="flex items-center gap-1.5"><CalendarDays size={13} className="text-lime"/>{displayDate(item.starts_at)}</span>{item.ends_at && <span className="flex items-center gap-1.5"><Clock3 size={13}/>{`Until ${new Date(item.ends_at).toLocaleTimeString("en-PK", {hour:"2-digit",minute:"2-digit"})}`}</span>}{item.location && <span className="flex items-center gap-1.5"><MapPin size={13}/>{item.location}</span>}</div>
              {(lead || contact || property) && <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500"><UserRound size={12}/>{[lead?.full_name, contact?.full_name, property?.title].filter(Boolean).join(" • ")}</p>}
              {item.notes && <p className="mt-2 text-xs text-zinc-500">{item.notes}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2"><select aria-label="Change appointment status" className="input min-w-36 py-2 text-xs" value={item.status} onChange={(e) => changeStatus(item, e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select><button title="Edit appointment" onClick={() => setModal(item)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-lime/30 hover:text-lime"><Pencil size={15}/></button><button title="Delete appointment" onClick={() => remove(item)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-red-400/30 hover:text-red-300"><Trash2 size={15}/></button></div>
          </div>;
        })}</div>
      }
    </GlassCard>
    {modal && <AppointmentModal initial={modal.id ? modal : null} leads={leads} contacts={contacts} properties={properties} onClose={() => setModal(null)} onSaved={saved}/>}
  </div>;
}
