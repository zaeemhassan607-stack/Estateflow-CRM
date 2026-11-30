import { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Edit3, Mail, MapPin, Phone, Plus, Search, Trash2, UserRound, Users, X, Link2 } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { createContact, deleteContact, fetchContacts, updateContact } from "../api/contacts";
import { fetchLeads } from "../api/leads";
import { getErrorMessage } from "../api/client";

const TYPES = ["buyer", "seller", "tenant", "landlord", "investor", "partner", "other"];
const EMPTY = { full_name: "", email: "", phone: "", city: "Sargodha", contact_type: "buyer", company: "", notes: "", linked_lead_id: "" };
const pretty = (value = "") => value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
const typeStyle = { buyer: "bg-cyan/10 text-cyan border-cyan/20", seller: "bg-lime/10 text-lime border-lime/20", tenant: "bg-ember/10 text-ember border-ember/20", landlord: "bg-violet-500/10 text-violet-300 border-violet-400/20", investor: "bg-sky-500/10 text-sky-300 border-sky-400/20", partner: "bg-white/5 text-zinc-300 border-white/10", other: "bg-white/5 text-zinc-400 border-white/10" };

function Field({ label, children }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>{children}</label>;
}

function ContactForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial ? { ...initial, email: initial.email || "", city: initial.city || "", company: initial.company || "", notes: initial.notes || "", linked_lead_id: initial.linked_lead_id ? String(initial.linked_lead_id) : "" } : EMPTY);
  const [leads, setLeads] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { fetchLeads().then(setLeads).catch(() => setLeads([])); }, []);
  const change = (event) => setForm((old) => ({ ...old, [event.target.name]: event.target.value }));

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    const payload = {
      ...form,
      email: form.email.trim() || null,
      city: form.city.trim() || null,
      company: form.company.trim() || null,
      notes: form.notes.trim() || null,
      linked_lead_id: form.linked_lead_id ? Number(form.linked_lead_id) : null,
    };
    try {
      if (initial?.id) await updateContact(initial.id, payload);
      else await createContact(payload);
      onSaved();
    } catch (err) { setError(getErrorMessage(err, "Could not save contact.")); }
    finally { setSaving(false); }
  }

  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="mx-auto my-5 max-w-3xl rounded-2xl border border-white/10 bg-ink-900 p-5 shadow-2xl sm:p-7">
      <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-lime">Contact workspace</p><h2 className="mt-1 text-2xl">{initial ? "Edit contact" : "Add new contact"}</h2></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X size={20}/></button></div>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input id="full_name" name="full_name" label="Full name" required minLength={2} maxLength={120} value={form.full_name} onChange={change}/>
          <Input id="phone" name="phone" label="Phone number" required minLength={7} maxLength={30} placeholder="03xx-xxxxxxx" value={form.phone} onChange={change}/>
          <Input id="email" name="email" type="email" label="Email (optional)" value={form.email} onChange={change}/>
          <Input id="city" name="city" label="City" value={form.city} onChange={change}/>
          <Field label="Contact type"><select name="contact_type" className="input" value={form.contact_type} onChange={change}>{TYPES.map((type) => <option key={type} value={type}>{pretty(type)}</option>)}</select></Field>
          <Input id="company" name="company" label="Company (optional)" value={form.company} onChange={change}/>
          <div className="sm:col-span-2"><Field label="Link to existing lead (optional)"><select name="linked_lead_id" className="input" value={form.linked_lead_id} onChange={change}><option value="">No linked lead</option>{leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.full_name} · {lead.phone}</option>)}</select></Field></div>
          <div className="sm:col-span-2"><Field label="Notes"><textarea name="notes" rows="3" maxLength={3000} className="input resize-y" placeholder="Relationship, requirements or follow-up notes..." value={form.notes} onChange={change}/></Field></div>
        </div>
        {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-white/10 pt-4"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{initial ? "Save changes" : "Create contact"}</Button></div>
      </form>
    </div>
  </div>;
}

function ContactRow({ contact, onEdit, onDelete }) {
  return <tr className="border-t border-white/5 hover:bg-white/[.025]">
    <td className="px-4 py-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime/10 text-lime"><UserRound size={17}/></span><div><p className="font-semibold text-white">{contact.full_name}</p><p className="text-xs text-zinc-500">{contact.company || "Individual contact"}</p></div></div></td>
    <td className="px-4 py-4"><p className="flex items-center gap-2 text-sm text-zinc-300"><Phone size={13} className="text-cyan"/>{contact.phone}</p>{contact.email && <p className="mt-1 flex items-center gap-2 text-xs text-zinc-500"><Mail size={12}/>{contact.email}</p>}</td>
    <td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${typeStyle[contact.contact_type] || typeStyle.other}`}>{pretty(contact.contact_type)}</span></td>
    <td className="px-4 py-4"><p className="flex items-center gap-1 text-sm text-zinc-400"><MapPin size={13}/>{contact.city || "—"}</p></td>
    <td className="px-4 py-4">{contact.linked_lead_id ? <span className="inline-flex items-center gap-1 text-xs text-cyan"><Link2 size={12}/>Lead #{contact.linked_lead_id}</span> : <span className="text-xs text-zinc-600">Not linked</span>}</td>
    <td className="px-4 py-4"><div className="flex justify-end gap-2"><button title="Edit contact" onClick={() => onEdit(contact)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-lime/30 hover:text-lime"><Edit3 size={14}/></button><button title="Delete contact" onClick={() => onDelete(contact)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-red-400/30 hover:text-red-300"><Trash2 size={14}/></button></div></td>
  </tr>;
}

export default function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ search: "", contact_type: "" });
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setContacts(await fetchContacts(filters)); }
    catch (err) { setError(getErrorMessage(err, "Could not load contacts.")); }
    finally { setLoading(false); }
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => ({
    total: contacts.length,
    buyers: contacts.filter((c) => c.contact_type === "buyer").length,
    sellers: contacts.filter((c) => c.contact_type === "seller").length,
    linked: contacts.filter((c) => c.linked_lead_id).length,
  }), [contacts]);

  async function remove(contact) {
    if (!window.confirm(`Delete contact "${contact.full_name}"? This cannot be undone.`)) return;
    try { await deleteContact(contact.id); setNotice("Contact deleted successfully."); await load(); }
    catch (err) { setError(getErrorMessage(err, "Could not delete contact.")); }
  }
  async function saved() { setModal(null); setNotice("Contact saved successfully."); await load(); }

  return <div className="space-y-6">
    <PageHeader title="Contacts" description="Keep buyers, sellers, investors and partners organised in one place." action={<Button onClick={() => setModal({ mode: "create" })}><Plus size={17}/>Add contact</Button>}/>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["All contacts", stats.total, Users, "text-cyan bg-cyan/10"],["Buyers", stats.buyers, UserRound, "text-lime bg-lime/10"],["Sellers", stats.sellers, Building2, "text-ember bg-ember/10"],["Linked to leads", stats.linked, Link2, "text-violet-300 bg-violet-500/10"]].map(([label, value, Icon, style]) => <GlassCard key={label} className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${style}`}><Icon size={19}/></span><div><p className="text-xs text-zinc-400">{label}</p><p className="text-2xl font-bold text-white">{value}</p></div></GlassCard>)}
    </div>
    <GlassCard>
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input className="input pl-10" placeholder="Search name, phone, email, company or city..." value={filters.search} onChange={(e) => setFilters((old) => ({ ...old, search: e.target.value }))}/></div>
        <select className="input lg:max-w-52" value={filters.contact_type} onChange={(e) => setFilters((old) => ({ ...old, contact_type: e.target.value }))}><option value="">All contact types</option>{TYPES.map((type) => <option key={type} value={type}>{pretty(type)}</option>)}</select>
      </div>
      {notice && <p className="mt-3 text-sm text-lime">{notice}</p>}
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead><tr className="text-[10px] uppercase tracking-[.15em] text-zinc-500"><th className="px-4 pb-3">Contact</th><th className="px-4 pb-3">Details</th><th className="px-4 pb-3">Type</th><th className="px-4 pb-3">City</th><th className="px-4 pb-3">Lead link</th><th className="px-4 pb-3 text-right">Actions</th></tr></thead><tbody>
        {loading ? <tr><td colSpan="6" className="px-4 py-12 text-center text-sm text-zinc-400">Loading contacts...</td></tr> : contacts.length ? contacts.map((contact) => <ContactRow key={contact.id} contact={contact} onEdit={setModal} onDelete={remove}/>) : <tr><td colSpan="6" className="px-4 py-12 text-center"><p className="font-medium text-white">No contacts found</p><p className="mt-1 text-sm text-zinc-500">Add your first buyer, seller or business contact.</p></td></tr>}
      </tbody></table></div>
    </GlassCard>
    {modal && <ContactForm initial={modal.id ? modal : null} onClose={() => setModal(null)} onSaved={saved}/>}
  </div>;
}
