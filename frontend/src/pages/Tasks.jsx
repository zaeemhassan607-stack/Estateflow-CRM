import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, CircleAlert, Clock3, ListChecks, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { fetchTasks, createTask, updateTask, updateTaskStatus, deleteTask } from "../api/tasks";
import { fetchLeads } from "../api/leads";
import { fetchContacts } from "../api/contacts";
import { fetchDeals } from "../api/deals";
import { getErrorMessage } from "../api/client";

const EMPTY = { title: "", description: "", status: "pending", priority: "medium", due_date: "", lead_id: "", contact_id: "", deal_id: "" };
const STATUSES = ["pending", "in_progress", "completed", "cancelled"];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const pretty = (value = "") => value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
const today = () => { const d = new Date(); const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return local.toISOString().slice(0, 10); };

function Field({ label, children }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>{children}</label>;
}

function TaskModal({ initial, leads, contacts, deals, onClose, onSaved }) {
  const [form, setForm] = useState(initial ? { ...initial, description: initial.description ?? "", due_date: initial.due_date ?? "", lead_id: initial.lead_id ?? "", contact_id: initial.contact_id ?? "", deal_id: initial.deal_id ?? "" } : { ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const change = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault(); setSaving(true); setError("");
    const payload = { ...form, due_date: form.due_date || null, lead_id: form.lead_id ? Number(form.lead_id) : null, contact_id: form.contact_id ? Number(form.contact_id) : null, deal_id: form.deal_id ? Number(form.deal_id) : null, description: form.description.trim() || null };
    try { if (initial?.id) await updateTask(initial.id, payload); else await createTask(payload); await onSaved(); }
    catch (err) { setError(getErrorMessage(err, "Could not save task.")); }
    finally { setSaving(false); }
  }
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="mx-auto my-5 max-w-2xl rounded-2xl border border-white/10 bg-ink-900 p-5 shadow-2xl sm:p-7">
      <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-lime">Work manager</p><h2 className="mt-1 text-2xl text-white">{initial ? "Edit task" : "Create task"}</h2></div><button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X size={20}/></button></div>
      <form onSubmit={submit} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Input id="title" name="title" label="Task title" required minLength={2} maxLength={160} value={form.title} onChange={change} placeholder="Call client about property viewing"/></div>
        <Field label="Priority"><select className="input" name="priority" value={form.priority} onChange={change}>{PRIORITIES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select></Field>
        <Field label="Status"><select className="input" name="status" value={form.status} onChange={change}>{STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select></Field>
        <Input id="due_date" name="due_date" type="date" label="Due date" value={form.due_date} onChange={change}/>
        <Field label="Related lead (optional)"><select className="input" name="lead_id" value={form.lead_id} onChange={change}><option value="">No linked lead</option>{leads.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></Field>
        <Field label="Related contact (optional)"><select className="input" name="contact_id" value={form.contact_id} onChange={change}><option value="">No linked contact</option>{contacts.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></Field>
        <Field label="Related deal (optional)"><select className="input" name="deal_id" value={form.deal_id} onChange={change}><option value="">No linked deal</option>{deals.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
        <div className="sm:col-span-2"><Field label="Description / follow-up notes"><textarea name="description" rows="3" maxLength={3000} className="input resize-y" value={form.description} onChange={change} placeholder="Add call notes or next steps..."/></Field></div>
      </div>{error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}<div className="flex justify-end gap-3 border-t border-white/10 pt-4"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{initial ? "Save changes" : "Create task"}</Button></div></form>
    </div>
  </div>;
}

export default function Tasks() {
  const [items, setItems] = useState([]); const [leads, setLeads] = useState([]); const [contacts, setContacts] = useState([]); const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [search, setSearch] = useState(""); const [filter, setFilter] = useState("all"); const [priorityFilter, setPriorityFilter] = useState("all"); const [modal, setModal] = useState(null);
  const load = useCallback(async () => { setLoading(true); setError(""); try { setItems(await fetchTasks({ search, status: filter === "all" ? "" : filter, priority: priorityFilter === "all" ? "" : priorityFilter })); } catch (err) { setError(getErrorMessage(err, "Could not load tasks.")); } finally { setLoading(false); } }, [search, filter, priorityFilter]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { Promise.all([fetchLeads(), fetchContacts(), fetchDeals()]).then(([l,c,d]) => { setLeads(l); setContacts(c); setDeals(d); }).catch((err) => setError(getErrorMessage(err, "Could not load linked records."))); }, []);
  const stats = useMemo(() => ({ total: items.length, pending: items.filter((x) => x.status === "pending" || x.status === "in_progress").length, completed: items.filter((x) => x.status === "completed").length, overdue: items.filter((x) => x.due_date && x.due_date < today() && !["completed", "cancelled"].includes(x.status)).length }), [items]);
  const linkedName = (item) => [leads.find((x) => x.id === item.lead_id)?.full_name, contacts.find((x) => x.id === item.contact_id)?.full_name, deals.find((x) => x.id === item.deal_id)?.title].filter(Boolean).join(" · ");
  async function saved() { setModal(null); setNotice("Task saved successfully."); await load(); }
  async function changeStatus(item, status) { try { await updateTaskStatus(item.id, status); setNotice(`Task marked ${pretty(status).toLowerCase()}.`); await load(); } catch (err) { setError(getErrorMessage(err, "Could not update task.")); } }
  async function remove(item) { if (!window.confirm(`Delete task "${item.title}"?`)) return; try { await deleteTask(item.id); setNotice("Task deleted."); await load(); } catch (err) { setError(getErrorMessage(err, "Could not delete task.")); } }
  const priorityStyle = { low: "text-zinc-300 bg-white/5", medium: "text-cyan bg-cyan/10", high: "text-ember bg-ember/10", urgent: "text-red-300 bg-red-500/10" };
  return <div className="space-y-6">
    <PageHeader title="Tasks & Follow-ups" description="Keep client follow-ups, team actions and deadlines on track." action={<Button onClick={() => setModal({ mode: "create" })}><Plus size={17}/>Add task</Button>}/>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["All tasks",stats.total,ListChecks,"text-cyan bg-cyan/10"],["Open tasks",stats.pending,Clock3,"text-ember bg-ember/10"],["Completed",stats.completed,CheckCircle2,"text-lime bg-lime/10"],["Overdue",stats.overdue,CircleAlert,"text-red-300 bg-red-500/10"]].map(([label,value,Icon,style]) => <GlassCard key={label} className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${style}`}><Icon size={19}/></span><div><p className="text-xs text-zinc-400">{label}</p><p className="mt-1 text-2xl font-bold text-white">{value}</p></div></GlassCard>)}</div>
    <GlassCard className="space-y-4"><div className="flex flex-col gap-3 lg:flex-row lg:items-center"><div className="relative w-full lg:max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input className="input pl-9" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)}/></div><select className="input lg:max-w-48" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All statuses</option>{STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select><select className="input lg:max-w-48" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}><option value="all">All priorities</option>{PRIORITIES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select></div>
      {notice && <p className="text-sm text-lime">{notice}</p>}{error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {loading ? <p className="py-12 text-center text-sm text-zinc-400">Loading tasks...</p> : items.length === 0 ? <div className="py-14 text-center"><CalendarClock className="mx-auto mb-3 text-zinc-600" size={32}/><p className="font-semibold text-white">No tasks found</p><p className="mt-1 text-sm text-zinc-500">Add a task to plan your next client follow-up.</p></div> : <div className="space-y-3">{items.map((item) => { const overdue = item.due_date && item.due_date < today() && !["completed", "cancelled"].includes(item.status); return <article key={item.id} className="flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[.025] p-4 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-white">{item.title}</h3><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${priorityStyle[item.priority]}`}>{pretty(item.priority)} priority</span><span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300">{pretty(item.status)}</span>{overdue && <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300">Overdue</span>}</div><div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400">{item.due_date && <span className={`flex items-center gap-1.5 ${overdue ? "text-red-300" : ""}`}><CalendarClock size={13}/>{new Date(`${item.due_date}T00:00:00`).toLocaleDateString("en-PK",{dateStyle:"medium"})}</span>}{linkedName(item) && <span>{linkedName(item)}</span>}</div>{item.description && <p className="mt-2 text-xs text-zinc-500">{item.description}</p>}</div><div className="flex flex-wrap items-center gap-2"><select aria-label={`Change status for ${item.title}`} className="input min-w-36 py-2 text-xs" value={item.status} onChange={(e) => changeStatus(item,e.target.value)}>{STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}</select><button title="Edit task" onClick={() => setModal(item)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-lime/30 hover:text-lime"><Pencil size={15}/></button><button title="Delete task" onClick={() => remove(item)} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:border-red-400/30 hover:text-red-300"><Trash2 size={15}/></button></div></article>; })}</div>}
    </GlassCard>
    {modal && <TaskModal initial={modal.id ? modal : null} leads={leads} contacts={contacts} deals={deals} onClose={() => setModal(null)} onSaved={saved}/>}
  </div>;
}
