import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";

type ImagePayload = { fileName: string; contentType: "image/jpeg" | "image/png" | "image/webp"; base64: string; preview: string };
type StoredImage = { id: number; imageUrl: string };
type Topic = { id: number; name: string; description?: string | null };
type AreaRow = { categoryName: string; subcategory: { id: number; categoryId: number; name: string; description?: string | null } };

const fieldClass = "h-10 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus:border-[#b8891d] focus:ring-2 focus:ring-[#b8891d]/15";
const panelClass = "rounded-2xl border border-[#102a43]/10 bg-white p-6 shadow-[0_14px_30px_-28px_rgba(16,42,67,.45)]";

function readImage(file: File) {
  return new Promise<ImagePayload | null>(resolve => {
    if (!( ["image/jpeg", "image/png", "image/webp"] as string[]).includes(file.type) || file.size > 5 * 1024 * 1024) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => {
      const preview = String(reader.result);
      resolve({ fileName: file.name, contentType: file.type as ImagePayload["contentType"], base64: preview.split(",")[1] ?? "", preview });
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminKnowledgeGallery() {
  const utils = trpc.useUtils();
  const { data: topics } = trpc.admin.categories.list.useQuery();
  const { data: areas } = trpc.admin.subcategories.list.useQuery();
  const { data: entries } = trpc.admin.knowledge.list.useQuery();
  const [topicId, setTopicId] = useState("");
  const [entryId, setEntryId] = useState<number | null>(null);
  const [areaId, setAreaId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [newImages, setNewImages] = useState<ImagePayload[]>([]);
  const [storedImages, setStoredImages] = useState<StoredImage[]>([]);
  const [removeImageIds, setRemoveImageIds] = useState<number[]>([]);
  const [removeLegacyImage, setRemoveLegacyImage] = useState(false);

  const visibleAreas = useMemo(
    () => (areas as AreaRow[] | undefined)?.filter(row => row.subcategory.categoryId === Number(topicId)) ?? [],
    [areas, topicId],
  );
  const visibleEntries = useMemo(
    () => (entries as any[] | undefined)?.filter(row => row.entry.subcategoryId === Number(areaId)) ?? [],
    [entries, areaId],
  );
  const selectedTopic = (topics as Topic[] | undefined)?.find(topic => String(topic.id) === topicId);
  const selectedArea = visibleAreas.find(row => String(row.subcategory.id) === areaId);

  const resetDraft = () => {
    setEntryId(null);
    setQuestion("");
    setAnswer("");
    setNewImages([]);
    setStoredImages([]);
    setRemoveImageIds([]);
    setRemoveLegacyImage(false);
  };
  const refresh = () => utils.admin.knowledge.list.invalidate();
  const create = trpc.admin.knowledge.create.useMutation({ onSuccess: () => { toast.success("Answer added."); resetDraft(); refresh(); }, onError: error => toast.error(error.message) });
  const update = trpc.admin.knowledge.update.useMutation({ onSuccess: () => { toast.success("Answer updated."); resetDraft(); refresh(); }, onError: error => toast.error(error.message) });
  const remove = trpc.admin.knowledge.delete.useMutation({ onSuccess: () => { toast.success("Answer deleted."); refresh(); }, onError: error => toast.error(error.message) });

  const selectFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    const accepted = (await Promise.all(files.map(file => readImage(file)))).filter((image): image is ImagePayload => Boolean(image));
    if (files.length !== accepted.length) toast.error("Only JPG, PNG, or WebP photos of 5 MB or less can be added.");
    const available = 8 - (storedImages.filter(image => !removeImageIds.includes(image.id)).length + newImages.length);
    if (accepted.length > available) toast.error(`You can keep up to 8 photos per answer. ${Math.max(available, 0)} more can be added.`);
    setNewImages(current => [...current, ...accepted.slice(0, Math.max(available, 0))]);
    event.target.value = "";
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!areaId) return toast.error("Choose a focused area.");
    const payload = { subcategoryId: Number(areaId), question, answer, sortOrder: 0, isActive: true, images: newImages.map(({ preview: _preview, ...image }) => image), removeImageIds, removeImage: removeLegacyImage };
    if (entryId) update.mutate({ id: entryId, ...payload }); else create.mutate(payload);
  };
  const edit = (row: any) => {
    setEntryId(row.entry.id);
    setAreaId(String(row.entry.subcategoryId));
    setQuestion(row.entry.question);
    setAnswer(row.entry.answer);
    setNewImages([]);
    setStoredImages(row.entry.images ?? []);
    setRemoveImageIds([]);
    setRemoveLegacyImage(false);
  };

  return <>
    <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.15em] text-[#b8891d]">Public help guidance</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#102a43]">Predefined questions & answers</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5c7590]">Choose a topic and focused area first, then manage only the Q&As belonging to that area.</p>
      </div>
    </div>
    <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
      <section className={panelClass}>
        <div className="mb-5 rounded-xl border border-[#102a43]/8 bg-[#f7f6f2] p-4">
          <p className="text-xs font-bold uppercase tracking-[.13em] text-[#b8891d]">1. Choose a topic</p>
          <select value={topicId} onChange={event => { setTopicId(event.target.value); setAreaId(""); resetDraft(); }} className={`${fieldClass} mt-2`} aria-label="Knowledge base topic">
            <option value="">Choose a topic</option>
            {(topics as Topic[] | undefined)?.map(topic => <option value={topic.id} key={topic.id}>{topic.name}</option>)}
          </select>
          {selectedTopic && <p className="mt-2 text-xs text-[#5c7590]">{selectedTopic.description || "Topic selected. Now choose a focused area."}</p>}
          <p className="mt-4 text-xs font-bold uppercase tracking-[.13em] text-[#b8891d]">2. Choose an area</p>
          <select value={areaId} onChange={event => { setAreaId(event.target.value); resetDraft(); }} className={`${fieldClass} mt-2`} aria-label="Knowledge base focused area" disabled={!topicId} required>
            <option value="">{topicId ? "Choose an area" : "Select a topic first"}</option>
            {visibleAreas.map(row => <option value={row.subcategory.id} key={row.subcategory.id}>{row.subcategory.name}</option>)}
          </select>
          {selectedArea && <p className="mt-2 text-xs text-[#5c7590]">Managing Q&As for <strong className="text-[#102a43]">{selectedArea.subcategory.name}</strong>.</p>}
        </div>
        <form className="grid gap-4" onSubmit={save}>
          <div><Label className="mb-2 block">Question</Label><Input required value={question} onChange={event => setQuestion(event.target.value)} placeholder="What should a visitor ask?" disabled={!areaId}/></div>
          <div><Label className="mb-2 block">Answer / instruction</Label><Textarea required value={answer} onChange={event => setAnswer(event.target.value)} className="min-h-40" placeholder="Give a clear, helpful answer." disabled={!areaId}/></div>
          <div>
            <Label className="mb-2 block">Supporting photos (optional)</Label>
            <label className={`flex items-center gap-3 rounded-xl border border-dashed border-[#102a43]/20 bg-[#f7f6f2] p-4 text-sm text-[#486581] ${areaId ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}><ImagePlus className="h-5 w-5 text-[#b8891d]"/><span>Add JPG, PNG, or WebP photos (5 MB each; up to 8 total)</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={selectFiles} disabled={!areaId}/></label>
            {(storedImages.length || newImages.length) > 0 && <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">{storedImages.filter(image => !removeImageIds.includes(image.id)).map(image => <div className="group relative" key={image.id}><img src={image.imageUrl} alt="Existing supporting photo" className="h-20 w-full rounded-lg border border-[#102a43]/10 object-cover"/><button type="button" onClick={() => setRemoveImageIds(current => [...current, image.id])} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-[#102a43]/90 text-white opacity-0 transition-opacity group-hover:opacity-100" aria-label="Remove photo"><X className="h-3.5 w-3.5"/></button></div>)}{newImages.map((image, index) => <div className="group relative" key={`${image.fileName}-${index}`}><img src={image.preview} alt={image.fileName} className="h-20 w-full rounded-lg border border-[#102a43]/10 object-cover"/><button type="button" onClick={() => setNewImages(current => current.filter((_, currentIndex) => currentIndex !== index))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-[#102a43]/90 text-white opacity-0 transition-opacity group-hover:opacity-100" aria-label="Remove selected photo"><X className="h-3.5 w-3.5"/></button></div>)}</div>}
          </div>
          <div className="flex gap-2"><Button type="submit" disabled={!areaId || create.isPending || update.isPending} className="bg-[#102a43] text-white hover:bg-[#163b5c]"><Plus className="mr-2 h-4 w-4"/>{entryId ? "Save answer" : "Add answer"}</Button>{entryId && <Button type="button" variant="ghost" onClick={resetDraft}>Cancel</Button>}</div>
        </form>
      </section>
      <section className={panelClass}>
        {!areaId ? <div className="rounded-xl bg-[#f7f6f2] p-8 text-center"><p className="font-serif text-2xl font-semibold text-[#102a43]">Choose a topic and area</p><p className="mt-2 text-sm leading-6 text-[#5c7590]">Existing Q&As will appear here after you select the focused area.</p></div> : <div className="divide-y divide-[#102a43]/8">{visibleEntries.length ? visibleEntries.map((row: any) => <article className="py-5 first:pt-0" key={row.entry.id}><div className="flex gap-4"><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[.12em] text-[#b8891d]">{row.categoryName} · {row.subcategoryName}</p><h3 className="mt-2 font-semibold text-[#102a43]">{row.entry.question}</h3><p className="mt-2 line-clamp-3 text-sm leading-6 text-[#5c7590]">{row.entry.answer}</p>{(row.entry.images?.length || row.entry.imageUrl) && <div className="mt-3 flex flex-wrap gap-2">{row.entry.images?.map((image: StoredImage) => <img src={image.imageUrl} alt="Supporting answer" className="h-16 w-20 rounded-lg border border-[#102a43]/10 object-cover" key={image.id}/>)}{!row.entry.images?.length && row.entry.imageUrl && <img src={row.entry.imageUrl} alt="Supporting answer" className="h-16 w-20 rounded-lg border border-[#102a43]/10 object-cover"/>}</div>}</div><div className="flex gap-2"><button type="button" onClick={() => edit(row)} className="h-8 text-[#b8891d]" aria-label="Edit answer"><Pencil className="h-4 w-4"/></button><button type="button" onClick={() => confirm("Delete this predefined answer?") && remove.mutate({ id: row.entry.id })} className="h-8 text-[#bf616a]" aria-label="Delete answer"><Trash2 className="h-4 w-4"/></button></div></div></article>) : <p className="rounded-xl bg-[#f7f6f2] p-5 text-center text-sm text-[#5c7590]">No Q&As have been added to this area yet. Use the form on the left to add one.</p>}</div>}
      </section>
    </div>
  </>;
}
