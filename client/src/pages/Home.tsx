import { Building2, ChevronRight, KeyRound, Search, ShieldCheck, Sparkles } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PublicLayout from "@/components/PublicLayout";
import { useCollege } from "@/contexts/CollegeContext";
import { trpc } from "@/lib/trpc";

export default function Home() {
  const [, setLocation] = useLocation();
  const { college, selectCollege, clearCollege } = useCollege();
  const [query, setQuery] = useState("");
  const [entryMessage, setEntryMessage] = useState<string | null>(null);
  useEffect(() => { if (college) setQuery(college.name); }, [college?.id]);
  const resolveCollege = trpc.colleges.resolve.useQuery({ query: query.trim() }, { enabled: false });
  const openCollege = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitted = query.trim();
    if (!submitted) { clearCollege(); setEntryMessage("No colleges found."); return; }
    setEntryMessage(null);
    const result = await resolveCollege.refetch({ throwOnError: false });
    if (!result.data) { clearCollege(); setEntryMessage("No colleges found."); return; }
    selectCollege(result.data);
    setQuery(result.data.name);
    setLocation("/help");
  };
  return <PublicLayout>
    <main>
      <section className="relative isolate overflow-hidden bg-[#e9ece7] py-16 sm:py-24">
        <div className="absolute inset-0 -z-10 opacity-75" style={{ backgroundImage: "radial-gradient(circle at 14% 18%, rgba(232,197,105,.55), transparent 26%), radial-gradient(circle at 87% 75%, rgba(144,190,168,.46), transparent 28%)" }} />
        <div className="container grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#b8891d]/25 bg-white/70 px-3 py-1.5 text-xs font-bold uppercase tracking-[.14em] text-[#856310]"><Sparkles className="h-3.5 w-3.5" /> College support, made clear</div>
            <p className="mt-8 font-serif text-2xl font-semibold tracking-[-.03em] text-[#b8891d]">WELCOME</p>
            <h1 className="mt-2 font-serif text-5xl font-semibold leading-[1.04] tracking-[-.05em] text-[#102a43] sm:text-6xl">Find your college. <span className="text-[#b8891d]">Find your answer.</span></h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#486581]">Search using your college name or its 10-character campus code to open the right helpdesk.</p>
            <form onSubmit={openCollege} className="mt-8 max-w-xl">
              <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-[#7e97aa]" />
              <Input value={query} onChange={event => { setQuery(event.target.value); setEntryMessage(null); }} placeholder="Enter college name or 10-character code" className="h-13 border-[#102a43]/15 bg-white pl-12 text-base shadow-[0_14px_30px_-24px_rgba(16,42,67,.55)]" aria-label="Enter college name or 10-character code" />
              </div>
              {entryMessage && <p role="alert" className="mt-3 text-sm font-semibold text-[#a13f38]">{entryMessage}</p>}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row"><Button type="submit" size="lg" disabled={resolveCollege.isFetching} className="gap-2 bg-[#102a43] text-white hover:bg-[#163b5c]">{resolveCollege.isFetching ? "Checking…" : "Open app"} <ChevronRight className="h-4 w-4" /></Button><Link href="/admin"><Button type="button" size="lg" variant="outline" className="gap-2 border-[#102a43]/20 bg-white/70 text-[#102a43] hover:bg-white"><KeyRound className="h-4 w-4" /> Run as administrator</Button></Link></div>
            </form>
            {college && <div className="mt-6 flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-2 rounded-xl border border-[#5b9279]/25 bg-white/70 px-3 py-2 text-sm font-semibold text-[#35556f]"><ShieldCheck className="h-4 w-4 text-[#5b9279]" /> {college.name} <span className="font-mono text-xs text-[#856310]">{college.code}</span></span><button onClick={clearCollege} className="text-sm font-semibold text-[#5c7590] hover:text-[#102a43]">Change college</button></div>}
          </div>
          <aside className="rounded-[2rem] bg-[#102a43] p-7 text-white shadow-[0_30px_70px_-30px_rgba(16,42,67,.65)] sm:p-9"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-[#e8c569]"><Building2 className="h-5 w-5" /></span><h2 className="mt-7 font-serif text-3xl font-semibold">One helpdesk, tailored to each campus.</h2><p className="mt-4 text-sm leading-7 text-white/70">Students can browse guidance, submit an enquiry, or track a request without an account. Campus teams maintain their own topics, areas, answers, and visual instructions.</p><div className="mt-8 space-y-4 border-t border-white/10 pt-6 text-sm"><p><span className="mr-3 font-serif text-xl text-[#e8c569]">01</span> Search and choose your college</p><p><span className="mr-3 font-serif text-xl text-[#e8c569]">02</span> Follow its support guide</p><p><span className="mr-3 font-serif text-xl text-[#e8c569]">03</span> Raise or track a request</p></div></aside>
        </div>
      </section>
    </main>
  </PublicLayout>;
}
