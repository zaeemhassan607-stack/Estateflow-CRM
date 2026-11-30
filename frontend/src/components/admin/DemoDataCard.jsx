import { useCallback, useEffect, useState } from "react";
import { Database, RefreshCw, Trash2 } from "lucide-react";
import GlassCard from "../ui/GlassCard";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { fetchDemoDataStatus, removeDemoData, seedDemoData } from "../../api/admin";
import { getErrorMessage } from "../../api/client";

const MODULES = [
  ["properties", "Properties"],
  ["leads", "Leads"],
  ["contacts", "Contacts"],
  ["deals", "Deals"],
  ["appointments", "Appointments"],
  ["tasks", "Tasks"],
];

function CountGrid({ counts }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {MODULES.map(([key, label]) => (
        <div key={key} className="rounded-xl border border-white/10 bg-white/[.025] px-3 py-2">
          <p className="text-xs text-zinc-500">{label}</p>
          <p className="text-lg font-semibold text-white">{counts?.[key] ?? 0}</p>
        </div>
      ))}
    </div>
  );
}

/** Admin-only card: insert / remove Pakistani demo data. Renders nothing for non-admins. */
export default function DemoDataCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const loadStatus = useCallback(async () => {
    if (!isAdmin) return;
    try { setStatus(await fetchDemoDataStatus()); } catch (e) { setError(getErrorMessage(e, "Could not load demo data status.")); }
  }, [isAdmin]);
  useEffect(() => { loadStatus(); }, [loadStatus]);

  if (!isAdmin) return null;

  async function seed() {
    setBusy("seed"); setError(""); setResult(null);
    try { setResult({ kind: "seed", data: await seedDemoData() }); await loadStatus(); }
    catch (e) { setError(getErrorMessage(e, "Could not add demo data.")); }
    finally { setBusy(""); }
  }

  async function remove() {
    if (!window.confirm("Remove all demo data? Only records created by the demo seeder will be deleted. Your real records are not touched.")) return;
    setBusy("remove"); setError(""); setResult(null);
    try { setResult({ kind: "remove", data: await removeDemoData() }); await loadStatus(); }
    catch (e) { setError(getErrorMessage(e, "Could not remove demo data.")); }
    finally { setBusy(""); }
  }

  const total = status?.total ?? 0;
  const data = result?.data;

  return (
    <GlassCard>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="rounded-xl bg-cyan/10 p-3 text-cyan"><Database size={20} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-white">Demo data</h2>
          <p className="text-xs text-zinc-500">Add realistic Pakistani sample records (Lahore, Islamabad, Karachi, Sargodha) or remove them again. Real records are never changed.</p>
        </div>
        <button onClick={loadStatus} className="rounded-lg p-2 text-zinc-400 hover:bg-white/5" title="Refresh demo data status" aria-label="Refresh demo data status"><RefreshCw size={15} /></button>
      </div>

      {error && <div role="alert" className="mb-3 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      <p className="text-sm text-zinc-400">
        {status ? (total > 0 ? `${total} demo records currently in the workspace.` : "No demo data in the workspace.") : "Checking demo data…"}
      </p>
      {status && total > 0 && <CountGrid counts={status.counts} />}

      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" onClick={seed} loading={busy === "seed"} disabled={busy !== ""}><Database size={16} /> Seed Demo Data</Button>
        <Button type="button" variant="secondary" onClick={remove} loading={busy === "remove"} disabled={busy !== "" || total === 0}><Trash2 size={16} /> Remove Demo Data</Button>
      </div>

      {data && (
        <div role="status" className="mt-4 rounded-xl border border-lime/20 bg-lime/10 p-3 text-sm text-lime">
          <p>{data.message}</p>
          <CountGrid counts={result.kind === "seed" ? data.inserted : data.removed} />
          {result.kind === "seed" && data.total_inserted > 0 && Object.values(data.skipped).some((n) => n > 0) && (
            <p className="mt-2 text-xs text-zinc-400">Some demo records already existed and were skipped, so nothing was duplicated.</p>
          )}
        </div>
      )}
    </GlassCard>
  );
}
