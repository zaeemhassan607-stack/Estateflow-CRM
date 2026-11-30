import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Users, UserPlus, Power, RefreshCw, Save, KeyRound } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";
import { changeMyPassword, createTeamMember, fetchTeam, updateMyProfile, updateTeamMember } from "../api/team";
import { fetchCurrentUser } from "../api/auth";
import { getErrorMessage } from "../api/client";
import DemoDataCard from "../components/admin/DemoDataCard";

const emptyMember = { full_name: "", email: "", password: "", role: "agent" };
export default function Team() {
  const { user, refreshUser } = useAuth();
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(emptyMember);
  const [profile, setProfile] = useState({ full_name: user?.full_name || "", email: user?.email || "" });
  const [passwords, setPasswords] = useState({ current_password: "", new_password: "" });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true); setError("");
    try { setMembers(await fetchTeam()); } catch (e) { setError(getErrorMessage(e, "Could not load team members.")); }
    finally { setLoading(false); }
  }, [isAdmin]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setProfile({ full_name: user?.full_name || "", email: user?.email || "" }); }, [user]);
  const updateForm = (e) => setForm((v) => ({ ...v, [e.target.name]: e.target.value }));
  const updateProfileForm = (e) => setProfile((v) => ({ ...v, [e.target.name]: e.target.value }));
  const updatePasswordForm = (e) => setPasswords((v) => ({ ...v, [e.target.name]: e.target.value }));

  async function addMember(e) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try { await createTeamMember(form); setForm(emptyMember); setNotice("Team member created successfully."); await load(); }
    catch (err) { setError(getErrorMessage(err, "Could not create team member.")); }
    finally { setSaving(false); }
  }
  async function toggleActive(member) {
    setError(""); setNotice("");
    try { await updateTeamMember(member.id, { is_active: !member.is_active }); setNotice(`${member.full_name} account updated.`); await load(); }
    catch (err) { setError(getErrorMessage(err, "Could not update account.")); }
  }
  async function changeRole(member, role) {
    setError(""); setNotice("");
    try { await updateTeamMember(member.id, { role }); setNotice(`${member.full_name}'s role updated.`); await load(); }
    catch (err) { setError(getErrorMessage(err, "Could not update role.")); await load(); }
  }
  async function saveProfile(e) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try { await updateMyProfile(profile); await refreshUser(); setNotice("Profile updated successfully."); }
    catch (err) { setError(getErrorMessage(err, "Could not update profile.")); }
    finally { setSaving(false); }
  }
  async function savePassword(e) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try { await changeMyPassword(passwords); setPasswords({ current_password: "", new_password: "" }); setNotice("Password changed successfully. Use the new password next time you log in."); }
    catch (err) { setError(getErrorMessage(err, "Could not change password.")); }
    finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <PageHeader title="Team & Settings" description="Manage workspace members, roles and your account settings." />
    {error && <div role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-lime/20 bg-lime/10 p-3 text-sm text-lime">{notice}</div>}

    <div className="grid gap-5 xl:grid-cols-2">
      <GlassCard>
        <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-cyan/10 p-3 text-cyan"><Users size={20}/></span><div><h2 className="text-lg font-semibold text-white">Workspace team</h2><p className="text-xs text-zinc-500">{isAdmin ? "Manage agents and administrator access." : "Only workspace admins can manage team members."}</p></div></div>
        {isAdmin ? <>
          <form onSubmit={addMember} className="mb-6 space-y-3 rounded-xl border border-white/10 bg-white/[.025] p-4">
            <h3 className="font-semibold text-white">Add team member</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input id="member-name" name="full_name" label="Full name" required minLength={2} value={form.full_name} onChange={updateForm}/>
              <Input id="member-email" name="email" type="email" label="Email address" required value={form.email} onChange={updateForm}/>
              <Input id="member-password" name="password" type="password" label="Temporary password" minLength={8} required value={form.password} onChange={updateForm}/>
              <label className="block"><span className="mb-1.5 block text-sm text-zinc-300">Role</span><select className="input" name="role" value={form.role} onChange={updateForm}><option value="agent">Agent</option><option value="admin">Admin</option></select></label>
            </div>
            <Button type="submit" loading={saving}><UserPlus size={16}/> Create member</Button>
          </form>
          <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-white">Team members</h3><button onClick={load} className="rounded-lg p-2 text-zinc-400 hover:bg-white/5" title="Refresh"><RefreshCw size={15}/></button></div>
          {loading ? <p className="py-6 text-sm text-zinc-500">Loading team…</p> : <div className="space-y-2">{members.map((member) => <div key={member.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime/10 font-bold text-lime">{member.full_name?.[0]?.toUpperCase()}</span>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-white">{member.full_name} {member.id === user?.id && <span className="text-xs text-lime">(You)</span>}</p><p className="truncate text-xs text-zinc-500">{member.email}</p></div>
            <select aria-label={`Role for ${member.full_name}`} className="input !w-auto !py-2 text-xs" value={member.role} disabled={member.id === user?.id} onChange={(e) => changeRole(member, e.target.value)}><option value="agent">Agent</option><option value="admin">Admin</option></select>
            <span className={`rounded-full border px-2.5 py-1 text-xs ${member.is_active ? "border-lime/20 bg-lime/10 text-lime" : "border-red-400/20 bg-red-500/10 text-red-300"}`}>{member.is_active ? "Active" : "Inactive"}</span>
            <button disabled={member.id === user?.id} onClick={() => toggleActive(member)} title={member.is_active ? "Deactivate" : "Activate"} className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:text-lime disabled:opacity-30"><Power size={15}/></button>
          </div>)}{!members.length && <p className="py-6 text-center text-sm text-zinc-500">No team members found.</p>}</div>}
        </> : <div className="rounded-xl border border-white/10 p-4 text-sm text-zinc-400"><ShieldCheck className="mb-2 text-cyan"/>Team management is restricted to admins. Contact your workspace administrator to manage members.</div>}
      </GlassCard>

      <div className="space-y-5">
        <GlassCard>
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-lime/10 p-3 text-lime"><Save size={20}/></span><div><h2 className="text-lg font-semibold text-white">My profile</h2><p className="text-xs text-zinc-500">Update your name and login email.</p></div></div>
          <form onSubmit={saveProfile} className="space-y-4"><Input id="profile-name" name="full_name" label="Full name" required minLength={2} value={profile.full_name} onChange={updateProfileForm}/><Input id="profile-email" name="email" type="email" label="Email address" required value={profile.email} onChange={updateProfileForm}/><Button type="submit" loading={saving}>Save profile</Button></form>
        </GlassCard>
        <GlassCard>
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-ember/10 p-3 text-ember"><KeyRound size={20}/></span><div><h2 className="text-lg font-semibold text-white">Change password</h2><p className="text-xs text-zinc-500">Choose a strong password with at least 8 characters.</p></div></div>
          <form onSubmit={savePassword} className="space-y-4"><Input id="current-password" name="current_password" type="password" label="Current password" required value={passwords.current_password} onChange={updatePasswordForm}/><Input id="new-password" name="new_password" type="password" label="New password" minLength={8} required value={passwords.new_password} onChange={updatePasswordForm}/><Button type="submit" loading={saving}>Update password</Button></form>
        </GlassCard>
      </div>
    </div>

    {isAdmin && <DemoDataCard />}
  </div>;
}
