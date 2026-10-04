import { FormEvent, useState } from "react";
import { CheckCircle2, Pencil, Save, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";

const panelClass = "rounded-2xl border border-[#102a43]/10 bg-white p-6 shadow-[0_14px_30px_-28px_rgba(16,42,67,.45)]";
const fieldClass = "h-10 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus:border-[#b8891d] focus:ring-2 focus:ring-[#b8891d]/15";

export default function StudentCorner() {
  const utils = trpc.useUtils();
  const { data: students, isLoading } = trpc.admin.students.list.useQuery();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const refresh = () => utils.admin.students.list.invalidate();
  const create = trpc.admin.students.create.useMutation({ onSuccess: () => { toast.success("Student account created."); setName(""); setEmail(""); setPassword(""); refresh(); }, onError: error => toast.error(error.message) });
  const update = trpc.admin.students.update.useMutation({ onSuccess: () => { toast.success("Student details updated."); setEditingId(null); refresh(); }, onError: error => toast.error(error.message) });

  const createStudent = (event: FormEvent) => {
    event.preventDefault();
    create.mutate({ name, email, password });
  };

  const saveStudent = (event: FormEvent) => {
    event.preventDefault();
    if (!editingId) return;
    update.mutate({ id: editingId, name: editName, email: editEmail });
  };

  return <>
    <div className="mb-8">
      <p className="text-xs font-bold uppercase tracking-[.15em] text-[#b8891d]">Student access</p>
      <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#102a43]">Student Corner</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5c7590]">Provide student login details for this college. Students can use their account to submit one enquiry and one complaint per day.</p>
    </div>
    <div className="grid gap-6 xl:grid-cols-[.82fr_1.18fr]">
      <section className={panelClass}>
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#e9ece7] text-[#b8891d]"><UserPlus className="h-5 w-5" /></span><div><p className="font-serif text-xl font-semibold text-[#102a43]">Create a student account</p><p className="text-sm text-[#5c7590]">The initial password is provided once.</p></div></div>
        <form onSubmit={createStudent} className="mt-6 grid gap-4">
          <div><Label className="mb-2 block">Name</Label><Input value={name} onChange={event => setName(event.target.value)} required minLength={2} maxLength={120} placeholder="Student name" /></div>
          <div><Label className="mb-2 block">Registered email</Label><Input type="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="student@college.edu" /></div>
          <div><Label className="mb-2 block">Initial password</Label><Input type="password" value={password} onChange={event => setPassword(event.target.value)} required minLength={8} placeholder="At least 8 characters" /><p className="mt-1 text-xs text-[#7e97aa]">Use at least 8 characters including a letter and a number.</p></div>
          <Button disabled={create.isPending} className="w-fit bg-[#102a43] text-white hover:bg-[#163b5c]"><UserPlus className="mr-2 h-4 w-4" />{create.isPending ? "Creating…" : "Create account"}</Button>
        </form>
        <div className="mt-6 border-t border-[#102a43]/8 pt-5"><p className="flex gap-2 text-sm font-semibold text-[#102a43]"><ShieldCheck className="h-4 w-4 text-[#b8891d]" /> Password protection</p><p className="mt-2 text-sm leading-6 text-[#5c7590]">The initial password is never displayed again. Once a student changes or resets it, the administrator cannot replace the password.</p></div>
      </section>
      <section className={panelClass}>
        <div className="flex items-center justify-between gap-4"><div><p className="font-serif text-xl font-semibold text-[#102a43]">Student accounts</p><p className="mt-1 text-sm text-[#5c7590]">Edit names and registered emails at any time.</p></div><span className="rounded-full bg-[#e9ece7] px-3 py-1 text-xs font-bold text-[#486581]">{students?.length ?? 0} total</span></div>
        <div className="mt-6 divide-y divide-[#102a43]/8">
          {isLoading ? <p className="py-6 text-sm text-[#5c7590]">Loading student accounts…</p> : students?.length ? students.map(student => editingId === student.id ? <form key={student.id} onSubmit={saveStudent} className="grid gap-3 py-5 first:pt-0"><div className="grid gap-3 sm:grid-cols-2"><div><Label className="mb-2 block">Name</Label><Input value={editName} onChange={event => setEditName(event.target.value)} required /></div><div><Label className="mb-2 block">Registered email</Label><Input type="email" value={editEmail} onChange={event => setEditEmail(event.target.value)} required /></div></div><div className="flex flex-wrap gap-2"><Button disabled={update.isPending} className="bg-[#102a43] text-white"><Save className="mr-2 h-4 w-4" />Save details</Button><Button type="button" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button></div></form> : <div key={student.id} className="flex flex-wrap items-start justify-between gap-4 py-5 first:pt-0"><div className="min-w-0"><p className="font-semibold text-[#102a43]">{student.name}</p><p className="mt-1 break-all text-sm text-[#5c7590]">{student.email}</p><p className="mt-2 flex items-center gap-1.5 text-xs text-[#7e97aa]">{student.passwordChangedByStudent ? <><CheckCircle2 className="h-3.5 w-3.5 text-[#4c866c]" /> Password changed by student; admin password edits are locked.</> : "Initial password is still active until the student changes it."}</p></div><Button type="button" variant="outline" onClick={() => { setEditingId(student.id); setEditName(student.name); setEditEmail(student.email); }} className="border-[#102a43]/15 text-[#102a43]"><Pencil className="mr-2 h-4 w-4" />Edit details</Button></div>) : <p className="rounded-xl bg-[#f7f6f2] p-5 text-center text-sm text-[#5c7590]">No student accounts yet. Create the first account on the left.</p>}
        </div>
      </section>
    </div>
  </>;
}
