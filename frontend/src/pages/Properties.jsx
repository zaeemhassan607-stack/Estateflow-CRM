import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bath, BedDouble, Building2, Check, ChevronDown, Edit3, Filter,
  MapPin, Maximize2, Plus, Search, Trash2, X,
} from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { createProperty, deleteProperty, fetchProperties, updateProperty } from "../api/properties";
import { getErrorMessage } from "../api/client";

const EMPTY_FORM = {
  title: "", property_type: "house", listing_type: "sale", price: "",
  bedrooms: "", bathrooms: "", area_value: "", area_unit: "Marla",
  city: "Sargodha", location: "", address: "", description: "",
  status: "available", image_url: "",
};
const TYPE_LABELS = {
  house: "House", apartment: "Apartment", plot: "Plot",
  commercial: "Commercial", office: "Office", farmhouse: "Farmhouse",
};
const STATUS_STYLES = {
  available: "border-lime/25 bg-lime/10 text-lime",
  reserved: "border-ember/25 bg-ember/10 text-ember",
  sold: "border-cyan/25 bg-cyan/10 text-cyan",
  rented: "border-cyan/25 bg-cyan/10 text-cyan",
};
const money = (value) => new Intl.NumberFormat("en-PK", {
  style: "currency", currency: "PKR", maximumFractionDigits: 0,
}).format(Number(value || 0));

function Field({ label, children }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium text-zinc-400">{label}</span>{children}</label>;
}
function SelectField({ label, value, onChange, children }) {
  return <Field label={label}><select className="input" value={value} onChange={onChange}>{children}</select></Field>;
}

function PropertyForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const change = (event) => setForm((old) => ({ ...old, [event.target.name]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError("");
    const payload = {
      ...form,
      price: Number(form.price),
      bedrooms: form.bedrooms === "" ? null : Number(form.bedrooms),
      bathrooms: form.bathrooms === "" ? null : Number(form.bathrooms),
      area_value: form.area_value === "" ? null : Number(form.area_value),
      image_url: form.image_url.trim() || null,
      address: form.address.trim() || null,
      description: form.description.trim() || null,
    };
    try {
      if (initial?.id) await updateProperty(initial.id, payload);
      else await createProperty(payload);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save this property."));
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mx-auto my-5 max-w-3xl rounded-2xl border border-white/10 bg-ink-900 p-5 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-lime">{initial?.id ? "Update listing" : "New listing"}</p><h2 className="mt-1 text-2xl">{initial?.id ? "Edit property" : "Add property"}</h2></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10" aria-label="Close"><X size={20}/></button></div>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Input id="title" name="title" label="Property title" placeholder="e.g. 10 Marla Modern Family House" required minLength={3} maxLength={160} value={form.title} onChange={change}/></div>
            <SelectField label="Property type" value={form.property_type} onChange={changeEvent("property_type", setForm)}>{Object.entries(TYPE_LABELS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</SelectField>
            <SelectField label="Listing type" value={form.listing_type} onChange={changeEvent("listing_type", setForm)}><option value="sale">For sale</option><option value="rent">For rent</option></SelectField>
            <Input id="price" name="price" type="number" label="Price (PKR)" placeholder="25000000" min="1" step="1" required value={form.price} onChange={change}/>
            <SelectField label="Listing status" value={form.status} onChange={changeEvent("status", setForm)}><option value="available">Available</option><option value="reserved">Reserved</option><option value="sold">Sold</option><option value="rented">Rented</option></SelectField>
            <Input id="bedrooms" name="bedrooms" type="number" label="Bedrooms (optional)" min="0" value={form.bedrooms} onChange={change}/>
            <Input id="bathrooms" name="bathrooms" type="number" label="Bathrooms (optional)" min="0" value={form.bathrooms} onChange={change}/>
            <Input id="area_value" name="area_value" type="number" label="Area (optional)" min="0.1" step="0.1" value={form.area_value} onChange={change}/>
            <SelectField label="Area unit" value={form.area_unit} onChange={changeEvent("area_unit", setForm)}><option>Marla</option><option>Kanal</option><option>Sq Ft</option><option>Sq Yd</option></SelectField>
            <Input id="city" name="city" label="City" required value={form.city} onChange={change}/>
            <Input id="location" name="location" label="Area / Society" placeholder="e.g. Satellite Town" required value={form.location} onChange={change}/>
            <div className="sm:col-span-2"><Input id="address" name="address" label="Full address (optional)" value={form.address || ""} onChange={change}/></div>
            <div className="sm:col-span-2"><Input id="image_url" name="image_url" type="url" label="Property image URL (optional)" placeholder="https://..." value={form.image_url || ""} onChange={change}/></div>
            <div className="sm:col-span-2"><Field label="Description"><textarea name="description" rows="3" maxLength="3000" className="input resize-y" placeholder="Describe the property…" value={form.description || ""} onChange={change}/></Field></div>
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-white/10 pt-4"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}><Check size={16}/>{initial?.id ? "Save changes" : "Create listing"}</Button></div>
        </form>
      </div>
    </div>
  );
}
function changeEvent(name, setForm) {
  return (event) => setForm((old) => ({ ...old, [name]: event.target.value }));
}

function PropertyCard({ property, onEdit, onDelete }) {
  return (
    <GlassCard className="group overflow-hidden !p-0">
      <div className="relative h-48 overflow-hidden bg-[radial-gradient(ellipse_at_55%_35%,rgba(200,245,66,.12),transparent_48%),linear-gradient(145deg,#26312e,#0b0e10_70%)]">
        {property.image_url ? <img src={property.image_url} alt={property.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" onError={(e) => { e.currentTarget.style.display = "none"; }}/> : <div className="grid h-full place-items-center text-lime/60"><Building2 size={54} strokeWidth={1}/></div>}
        <span className={`absolute left-4 top-4 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur ${STATUS_STYLES[property.status] || STATUS_STYLES.available}`}>{property.status}</span>
        <span className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[10px] font-semibold uppercase text-white">{property.listing_type === "rent" ? "For rent" : "For sale"}</span>
      </div>
      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-lime">{TYPE_LABELS[property.property_type] || property.property_type}</p>
        <h3 className="mt-1 line-clamp-1 text-xl normal-case tracking-normal">{property.title}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-400"><MapPin size={14} className="shrink-0 text-cyan"/>{property.location}, {property.city}</p>
        <p className="mt-4 text-xl font-bold text-white">{money(property.price)}</p>
        <div className="mt-4 flex flex-wrap gap-3 border-t border-white/10 pt-3 text-xs text-zinc-400">
          {property.bedrooms != null && <span className="flex items-center gap-1"><BedDouble size={14}/>{property.bedrooms} beds</span>}
          {property.bathrooms != null && <span className="flex items-center gap-1"><Bath size={14}/>{property.bathrooms} baths</span>}
          {property.area_value != null && <span className="flex items-center gap-1"><Maximize2 size={14}/>{Number(property.area_value)} {property.area_unit}</span>}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => onEdit(property)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-lime/30 hover:text-lime"><Edit3 size={14}/>Edit</button>
          <button onClick={() => onDelete(property)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-red-400/30 hover:text-red-300"><Trash2 size={14}/>Delete</button>
        </div>
      </div>
    </GlassCard>
  );
}

export default function Properties() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ search: "", city: "", property_type: "", listing_type: "", status: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setProperties(await fetchProperties(filters)); }
    catch (err) { setError(getErrorMessage(err, "Could not load properties.")); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => ({
    total: properties.length,
    available: properties.filter((p) => p.status === "available").length,
    sale: properties.filter((p) => p.listing_type === "sale").length,
  }), [properties]);

  async function remove(property) {
    if (!window.confirm(`Delete "${property.title}"? This cannot be undone.`)) return;
    try {
      await deleteProperty(property.id);
      setNotice("Property deleted.");
      load();
    } catch (err) { setError(getErrorMessage(err, "Could not delete property.")); }
  }

  async function saved() {
    setModal(null); setNotice("Property saved successfully."); await load();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Properties" description="Manage your real estate listings, prices and availability."
        action={<Button onClick={() => setModal({ mode: "create" })}><Plus size={17}/>Add property</Button>}/>
      <div className="grid gap-3 sm:grid-cols-3">
        {[["Total listings", stats.total, Building2], ["Available", stats.available, Check], ["For sale", stats.sale, Filter]].map(([label,value,Icon])=><GlassCard key={label} className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/10 text-lime"><Icon size={18}/></span><div><p className="text-xs text-zinc-400">{label}</p><p className="text-2xl font-bold text-white">{value}</p></div></GlassCard>)}
      </div>
      <GlassCard>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input className="input pl-10" placeholder="Search title, city or area…" value={filters.search} onChange={(e)=>setFilters((f)=>({...f,search:e.target.value}))}/></div>
          <Button variant="secondary" onClick={()=>setShowFilters((v)=>!v)}><Filter size={16}/>Filters<ChevronDown size={15}/></Button>
        </div>
        {showFilters && <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
          <Field label="Property type"><select className="input" value={filters.property_type} onChange={(e)=>setFilters((f)=>({...f,property_type:e.target.value}))}><option value="">All types</option>{Object.entries(TYPE_LABELS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Listing type"><select className="input" value={filters.listing_type} onChange={(e)=>setFilters((f)=>({...f,listing_type:e.target.value}))}><option value="">Sale & rent</option><option value="sale">For sale</option><option value="rent">For rent</option></select></Field>
          <Field label="Status"><select className="input" value={filters.status} onChange={(e)=>setFilters((f)=>({...f,status:e.target.value}))}><option value="">All statuses</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="sold">Sold</option><option value="rented">Rented</option></select></Field>
          <Field label="City"><input className="input" placeholder="Filter by city" value={filters.city} onChange={(e)=>setFilters((f)=>({...f,city:e.target.value}))}/></Field>
          <div className="flex items-end"><Button variant="ghost" onClick={()=>setFilters({search:"",city:"",property_type:"",listing_type:"",status:""})}><X size={15}/>Clear filters</Button></div>
        </div>}
      </GlassCard>
      {notice && <p className="rounded-xl border border-lime/20 bg-lime/10 px-4 py-3 text-sm text-lime">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      {loading ? <div className="py-16 text-center text-sm text-zinc-500">Loading property listings…</div>
        : properties.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{properties.map((property)=><PropertyCard key={property.id} property={property} onEdit={setModal} onDelete={remove}/>)}</div>
        : <GlassCard className="py-14 text-center"><Building2 size={38} className="mx-auto text-zinc-600"/><h2 className="mt-4 text-2xl normal-case">No properties found</h2><p className="mt-2 text-sm text-zinc-500">Add your first listing or change the filters.</p><Button className="mt-5" onClick={()=>setModal({mode:"create"})}><Plus size={16}/>Add first property</Button></GlassCard>}
      {modal && <PropertyForm initial={modal.id ? modal : null} onClose={()=>setModal(null)} onSaved={saved}/>}
    </div>
  );
}
