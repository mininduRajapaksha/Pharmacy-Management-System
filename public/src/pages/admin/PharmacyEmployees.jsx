import { useEffect, useMemo, useState } from "react";
import { Eye, MoreHorizontal, Pencil, Plus, Search, UserRound, UserRoundCheck, UserRoundX, X } from "lucide-react";
import { getEmployees } from "../../services/pharmacyApi";

const roles = ["All roles", "Pharmacist", "Cashier", "Inventory Manager"];

export default function PharmacyEmployees() {
  const [employees, setEmployees] = useState([]);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState(roles[0]);
  const [status, setStatus] = useState("All statuses");
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { getEmployees().then(setEmployees); }, []);

  const filtered = useMemo(() => employees.filter((employee) => {
    const matchesQuery = `${employee.name} ${employee.email} ${employee.role}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (role === "All roles" || employee.role === role) && (status === "All statuses" || employee.status === status);
  }), [employees, query, role, status]);

  const toggleStatus = (id) => setEmployees((items) => items.map((item) => item.id === id ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" } : item));

  return (
    <main>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-[24px] font-semibold text-body-text">Employee Management</h1><p className="mt-1 text-[13px] text-muted">Manage your pharmacy team and access roles.</p></div>
        <button onClick={() => setShowForm(true)} className="flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark"><Plus size={17} /> Register employee</button>
      </div>
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[{ label: "Total employees", value: employees.length, icon: UserRound }, { label: "Active employees", value: employees.filter((item) => item.status === "Active").length, icon: UserRoundCheck }, { label: "Inactive employees", value: employees.filter((item) => item.status === "Inactive").length, icon: UserRoundX }].map(({ label, value, icon: Icon }) => <div key={label} className="rounded-xl border border-divider bg-white p-4"><div className="flex items-center justify-between"><span className="text-[13px] text-muted">{label}</span><Icon size={18} className="text-primary" /></div><p className="mt-2 text-[25px] font-semibold text-body-text">{value}</p></div>)}
      </div>
      <div className="overflow-hidden rounded-xl border border-divider bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-divider p-4"><div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-2.5 text-muted" size={17} /><input aria-label="Search employees" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employees..." className="h-9 w-full rounded-lg border border-input-border pl-9 pr-3 text-sm outline-none focus:border-primary" /></div><select value={role} onChange={(event) => setRole(event.target.value)} className="h-9 rounded-lg border border-input-border bg-white px-3 text-sm text-body-text outline-none">{roles.map((item) => <option key={item}>{item}</option>)}</select><select value={status} onChange={(event) => setStatus(event.target.value)} className="h-9 rounded-lg border border-input-border bg-white px-3 text-sm text-body-text outline-none"><option>All statuses</option><option>Active</option><option>Inactive</option></select></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-table-header text-[12px] font-semibold uppercase tracking-wide text-muted"><tr><th className="px-5 py-3">Employee</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Contact</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-divider">{filtered.map((employee) => <tr key={employee.id} className="hover:bg-app-background"><td className="px-5 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-xs font-semibold text-primary">{employee.initials}</span><div><p className="text-sm font-semibold text-body-text">{employee.name}</p><p className="text-xs text-muted">{employee.email}</p></div></div></td><td className="px-5 py-4 text-sm text-body-text">{employee.role}</td><td className="px-5 py-4 text-sm text-muted">{employee.phone}</td><td className="px-5 py-4 text-sm text-muted">{employee.joined}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${employee.status === "Active" ? "bg-green-100 text-success-strong" : "bg-slate-100 text-muted"}`}>{employee.status}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button title="View details" onClick={() => setSelected(employee)} className="rounded p-2 text-muted hover:bg-primary-light hover:text-primary"><Eye size={16} /></button><button title="Edit employee" onClick={() => setShowForm(true)} className="rounded p-2 text-muted hover:bg-primary-light hover:text-primary"><Pencil size={16} /></button><button title="Activate or deactivate" onClick={() => toggleStatus(employee.id)} className="rounded p-2 text-muted hover:bg-slate-100"><MoreHorizontal size={16} /></button></div></td></tr>)}</tbody></table></div>
        {!filtered.length && <div className="p-10 text-center text-sm text-muted">No employees match your filters.</div>}
      </div>
      {(selected || showForm) && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4"><div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl"> <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-semibold text-body-text">{selected ? "Employee details" : "Register employee"}</h2><button onClick={() => { setSelected(null); setShowForm(false); }} className="text-muted hover:text-body-text"><X size={19} /></button></div>{selected ? <div className="space-y-4"><div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light font-semibold text-primary">{selected.initials}</span><div><p className="font-semibold text-body-text">{selected.name}</p><p className="text-sm text-muted">{selected.role}</p></div></div><div className="grid grid-cols-2 gap-3 text-sm"><div><p className="text-xs text-muted">Email</p><p className="mt-1 text-body-text">{selected.email}</p></div><div><p className="text-xs text-muted">Phone</p><p className="mt-1 text-body-text">{selected.phone}</p></div><div><p className="text-xs text-muted">Joined</p><p className="mt-1 text-body-text">{selected.joined}</p></div><div><p className="text-xs text-muted">Status</p><p className="mt-1 text-body-text">{selected.status}</p></div></div></div> : <form onSubmit={(event) => { event.preventDefault(); setShowForm(false); }} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2">{["Full name", "Email address", "Phone number"].map((label) => <label key={label} className="text-sm font-medium text-body-text">{label}<input required className="mt-1 h-10 w-full rounded-lg border border-input-border px-3 text-sm outline-none focus:border-primary" placeholder={label} /></label>)}<label className="text-sm font-medium text-body-text">Role<select className="mt-1 h-10 w-full rounded-lg border border-input-border bg-white px-3 text-sm outline-none"><option>Pharmacist</option><option>Cashier</option><option>Inventory Manager</option></select></label></div><div className="flex justify-end gap-3"><button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-input-border px-4 py-2 text-sm font-medium text-body-text">Cancel</button><button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">Save employee</button></div></form>}</div></div>}
    </main>
  );
}

