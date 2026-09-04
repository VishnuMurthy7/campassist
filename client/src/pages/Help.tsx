import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  HelpCircle,
  ImageIcon,
  MessageSquarePlus,
  Minus,
  Search,
  Plus,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { Link } from "wouter";
import { useEffect, useRef, useState } from "react";
import PublicLayout from "@/components/PublicLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useCollege } from "@/contexts/CollegeContext";
import { trpc } from "@/lib/trpc";

type Photo = { id: number; imageUrl: string };

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

export type ViewerPosition = { x: number; y: number };

export const clampViewerZoom = (zoom: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(zoom.toFixed(2))));

export const applyViewerZoom = (zoom: number, delta: number) => clampViewerZoom(zoom + delta);

export const applyViewerPan = (position: ViewerPosition, key: string, shiftKey = false): ViewerPosition => {
  const step = shiftKey ? 48 : 24;
  return {
    x: position.x + (key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0),
    y: position.y + (key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0),
  };
};

export const applyViewerDrag = (position: ViewerPosition, start: { x: number; y: number }, current: { x: number; y: number }) => ({
  x: position.x + current.x - start.x,
  y: position.y + current.y - start.y,
});

export const applyViewerPinchZoom = (zoom: number, previousDistance: number, distance: number) =>
  previousDistance > 0 && distance > 0 ? clampViewerZoom(zoom * (distance / previousDistance)) : zoom;

function PhotoGallery({
  question,
  onOpenPhoto,
}: {
  question: { question: string; imageUrl?: string | null; images?: Photo[] };
  onOpenPhoto: (photo: Photo, index: number, question: string) => void;
}) {
  const photos = question.images?.length
    ? question.images
    : question.imageUrl
      ? [{ id: 0, imageUrl: question.imageUrl }]
      : [];

  if (!photos.length) return null;

  return (
    <figure className="mt-4">
      <div className={`grid gap-3 ${photos.length === 1 ? "max-w-md" : "grid-cols-2"}`}>
        {photos.map((photo, index) => (
          <button
            type="button"
            onClick={() => onOpenPhoto(photo, index, question.question)}
            key={photo.id}
            className="group overflow-hidden rounded-xl border border-[#102a43]/10 bg-white text-left focus:outline-none focus:ring-2 focus:ring-[#b8891d] focus:ring-offset-2"
            aria-label={`View supporting photo ${index + 1} for ${question.question}`}
          >
            <img
              src={photo.imageUrl}
              alt={`Supporting photo ${index + 1} for ${question.question}`}
              className="h-40 w-full object-cover transition-transform duration-200 group-hover:scale-[1.02] sm:h-52"
            />
          </button>
        ))}
      </div>
      <figcaption className="mt-2 flex items-center gap-2 text-xs text-[#5c7590]">
        <ImageIcon className="h-3.5 w-3.5" />
        {photos.length === 1
          ? "Added by the campus support team — select the photo to view it here"
          : `${photos.length} supporting photos added by the campus support team — select one to view it here`}
      </figcaption>
    </figure>
  );
}

export default function Help() {
  const { college } = useCollege();
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [subcategoryId, setSubcategoryId] = useState<number | null>(null);
  const [questionId, setQuestionId] = useState<number | null>(null);
  const [relatedExpanded, setRelatedExpanded] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [questionSearch, setQuestionSearch] = useState("");
  const [isRefreshingQuestions, setIsRefreshingQuestions] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const pullStartYRef = useRef<number | null>(null);
  const [viewerPhoto, setViewerPhoto] = useState<{ imageUrl: string; alt: string } | null>(null);
  const [viewerZoom, setViewerZoom] = useState(MIN_ZOOM);
  const [viewerPosition, setViewerPosition] = useState({ x: 0, y: 0 });
  const viewerOpenRef = useRef(false);
  const viewerBackNavigationRef = useRef(false);
  const suppressNextHelpBackRef = useRef(false);
  const pointerMapRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const pinchDistanceRef = useRef<number | null>(null);
  const enabled = Boolean(college);

  const { data: categories, isLoading: categoriesLoading, isError: categoriesError } = trpc.catalog.categories.useQuery(
    { collegeId: college?.id ?? 0 },
    { enabled },
  );
  const { data: subcategories, isLoading: subcategoriesLoading, isError: subcategoriesError } = trpc.catalog.subcategories.useQuery(
    { collegeId: college?.id ?? 0, categoryId: categoryId ?? 0 },
    { enabled: enabled && Boolean(categoryId) },
  );
  const { data: questions, isLoading: questionsLoading, isError: questionsError, refetch: refetchQuestions } = trpc.catalog.questions.useQuery(
    { collegeId: college?.id ?? 0, subcategoryId: subcategoryId ?? 0 },
    { enabled: enabled && Boolean(subcategoryId) },
  );
  const { data: relatedQuestions, isLoading: relatedLoading } = trpc.catalog.relatedQuestions.useQuery(
    { collegeId: college?.id ?? 0, questionId: questionId ?? 0 },
    { enabled: enabled && Boolean(questionId) },
  );
  const [cachedQuestions, setCachedQuestions] = useState<typeof questions>(undefined);
  const questionCacheKey = college?.id && subcategoryId ? `campassist:questions:${college.id}:${subcategoryId}` : null;

  useEffect(() => {
    if (!questionCacheKey) {
      setCachedQuestions(undefined);
      return;
    }
    try {
      const raw = window.localStorage.getItem(questionCacheKey);
      setCachedQuestions(raw ? JSON.parse(raw) : undefined);
    } catch {
      setCachedQuestions(undefined);
    }
  }, [questionCacheKey]);

  useEffect(() => {
    if (!questionCacheKey || !questions) return;
    try {
      window.localStorage.setItem(questionCacheKey, JSON.stringify(questions));
      setCachedQuestions(questions);
    } catch {
      // Offline cache is best effort when storage is unavailable or full.
    }
  }, [questionCacheKey, questions]);

  useEffect(() => {
    if (!viewerPhoto) return;
    const viewerHash = "#campassist-photo-viewer";
    if (window.location.hash !== viewerHash) {
      window.history.pushState(
        { campassistPhotoViewer: true },
        "",
        `${window.location.pathname}${window.location.search}${viewerHash}`,
      );
    }
    const closeOnBack = () => {
      const wasProgrammaticBack = viewerBackNavigationRef.current;
      viewerBackNavigationRef.current = false;
      viewerOpenRef.current = false;
      if (wasProgrammaticBack) suppressNextHelpBackRef.current = true;
      setViewerPhoto(null);
      resetViewerTransform();
    };
    const handleViewerKeyDown = (event: KeyboardEvent) => {
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setViewerZoom(zoom => applyViewerZoom(zoom, ZOOM_STEP));
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        setViewerZoom(zoom => applyViewerZoom(zoom, -ZOOM_STEP));
      } else if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        setViewerPosition(position => applyViewerPan(position, event.key, event.shiftKey));
      }
    };
    window.addEventListener("keydown", handleViewerKeyDown);
    window.addEventListener("popstate", closeOnBack);
    return () => {
      window.removeEventListener("keydown", handleViewerKeyDown);
      window.removeEventListener("popstate", closeOnBack);
    };
  }, [viewerPhoto]);

  const resetViewerTransform = () => {
    setViewerZoom(MIN_ZOOM);
    setViewerPosition({ x: 0, y: 0 });
  };

  const closeViewer = () => {
    const shouldUseBack = window.location.hash === "#campassist-photo-viewer";
    viewerOpenRef.current = false;
    setViewerPhoto(null);
    resetViewerTransform();
    pointerMapRef.current.clear();
    dragRef.current = null;
    pinchDistanceRef.current = null;
    if (shouldUseBack) {
      viewerBackNavigationRef.current = true;
      window.history.back();
    }
  };

  const openViewer = (photo: Photo, index: number, questionText: string) => {
    resetViewerTransform();
    viewerOpenRef.current = true;
    setViewerPhoto({ imageUrl: photo.imageUrl, alt: `Supporting photo ${index + 1} for ${questionText}` });
  };

  const pointerDistance = (first: { x: number; y: number }, second: { x: number; y: number }) =>
    Math.hypot(first.x - second.x, first.y - second.y);

  const handleViewerPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail for synthetic/canceled events; tracking still works on the surface.
    }
    pointerMapRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointerMapRef.current.size === 1) {
      dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    } else if (pointerMapRef.current.size === 2) {
      const points = Array.from(pointerMapRef.current.values());
      pinchDistanceRef.current = pointerDistance(points[0], points[1]);
      dragRef.current = null;
    }
  };

  const handleViewerPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerMapRef.current.has(event.pointerId)) return;
    pointerMapRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointerMapRef.current.size >= 2) {
      const points = Array.from(pointerMapRef.current.values());
      const distance = pointerDistance(points[0], points[1]);
      const previousDistance = pinchDistanceRef.current;
      if (previousDistance && distance > 0) {
        setViewerZoom(zoom => applyViewerPinchZoom(zoom, previousDistance, distance));
      }
      pinchDistanceRef.current = distance;
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setViewerPosition(position => applyViewerDrag(position, drag, { x: event.clientX, y: event.clientY }));
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const handleViewerPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    pointerMapRef.current.delete(event.pointerId);
    if (pointerMapRef.current.size < 2) pinchDistanceRef.current = null;
    const remaining = Array.from(pointerMapRef.current.entries());
    dragRef.current = remaining.length === 1
      ? { pointerId: remaining[0][0], x: remaining[0][1].x, y: remaining[0][1].y }
      : null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // The pointer may already have been released by the browser.
    }
  };

  const refreshQuestions = async () => {
    if (!subcategoryId || isRefreshingQuestions) return;
    setIsRefreshingQuestions(true);
    setPullDistance(0);
    try {
      await refetchQuestions();
    } finally {
      setIsRefreshingQuestions(false);
    }
  };

  const handleQuestionListTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 0 && !questionsLoading && !isRefreshingQuestions) {
      pullStartYRef.current = event.touches[0]?.clientY ?? null;
    }
  };

  const handleQuestionListTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (pullStartYRef.current === null) return;
    const distance = Math.max(0, Math.min(96, (event.touches[0]?.clientY ?? 0) - pullStartYRef.current));
    if (distance > 0) {
      event.preventDefault();
      setPullDistance(distance);
    }
  };

  const handleQuestionListTouchEnd = () => {
    if (pullDistance >= 64) void refreshQuestions();
    pullStartYRef.current = null;
    if (pullDistance < 64) setPullDistance(0);
  };

  const handleViewerWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const direction = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
    setViewerZoom(zoom => applyViewerZoom(zoom, direction));
  };

  const pushHelpStep = (step: "category" | "subcategory" | "question") => {
    window.history.pushState({ campassistHelpStep: step }, "", window.location.href);
  };

  const openQuestion = (id: number, shouldPush = true) => {
    if (shouldPush) pushHelpStep("question");
    setQuestionId(id);
    setRelatedExpanded(false);
    setViewerPhoto(null);
    resetViewerTransform();
  };

  useEffect(() => {
    const updateBackToTopVisibility = () => setShowBackToTop(window.scrollY > 480);
    updateBackToTopVisibility();
    window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateBackToTopVisibility);
  }, []);

  useEffect(() => {
    const handleHelpBack = (event: PopStateEvent) => {
      if (viewerOpenRef.current) return;
      if (suppressNextHelpBackRef.current) {
        suppressNextHelpBackRef.current = false;
        return;
      }
      if (questionId) {
        setQuestionId(null);
        setRelatedExpanded(false);
        return;
      }
      if (subcategoryId) {
        setSubcategoryId(null);
        setRelatedExpanded(false);
        return;
      }
      if (categoryId) setCategoryId(null);
    };
    window.addEventListener("popstate", handleHelpBack);
    return () => window.removeEventListener("popstate", handleHelpBack);
  }, [categoryId, questionId, subcategoryId]);

  const selectCategory = (id: number | null) => {
    if (id) pushHelpStep("category");
    setCategoryId(id);
    setSubcategoryId(null);
    setQuestionId(null);
    setRelatedExpanded(false);
    setQuestionSearch("");
    setViewerPhoto(null);
    resetViewerTransform();
  };

  const selectSubcategory = (id: number | null) => {
    if (id) pushHelpStep("subcategory");
    setSubcategoryId(id);
    setQuestionId(null);
    setRelatedExpanded(false);
    if (id !== null) setQuestionSearch("");
    setViewerPhoto(null);
    resetViewerTransform();
  };

  const openRelatedQuestion = (related: { id: number; categoryId: number; subcategoryId: number }) => {
    pushHelpStep("question");
    setCategoryId(related.categoryId);
    setSubcategoryId(related.subcategoryId);
    openQuestion(related.id, false);
  };

  if (!college) {
    return (
      <PublicLayout>
        <main className="container py-20 text-center">
          <h1 className="font-serif text-4xl font-semibold">Choose a college first.</h1>
          <p className="mt-3 text-[#5c7590]">The help guide changes for each campus.</p>
          <Link href="/"><Button className="mt-7 bg-[#102a43] text-white">Find my college</Button></Link>
        </main>
      </PublicLayout>
    );
  }

  const selectedCategory = categories?.find(item => item.id === categoryId);
  const selectedSubcategory = subcategories?.find(item => item.id === subcategoryId);
  const availableQuestions = questions ?? cachedQuestions;
  const showingCachedQuestions = !questions && Boolean(cachedQuestions?.length);
  const guidanceError = categoriesError || (Boolean(categoryId) && subcategoriesError) || (Boolean(subcategoryId) && questionsError && !showingCachedQuestions);
  const guidanceEmpty = (!categoriesLoading && categories?.length === 0)
    || (Boolean(categoryId) && !subcategoryId && !subcategoriesLoading && subcategories?.length === 0)
    || (Boolean(subcategoryId) && !questionsLoading && !availableQuestions?.length);
  const zoomPercent = Math.round(viewerZoom * 100);
  const normalizedQuestionSearch = questionSearch.trim().toLowerCase();
  const filteredQuestions = availableQuestions?.filter(question => !normalizedQuestionSearch || `${question.question} ${question.answer}`.toLowerCase().includes(normalizedQuestionSearch)) ?? [];

  return (
    <PublicLayout>
      <main className="container min-w-0 max-w-full overflow-x-hidden py-12 sm:py-16">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#b8891d]">{college.name} · Guided campus help</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[#102a43] sm:text-5xl">Let’s find your answer.</h1>
          <p className="mt-4 text-lg leading-8 text-[#5c7590]">Choose a topic, then a focused area. We will bring you the relevant campus information in a few simple steps.</p>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-2 text-sm">
          <span className={`rounded-full px-3 py-1.5 font-medium ${!categoryId ? "bg-[#102a43] text-white" : "bg-[#e9ece7] text-[#486581]"}`}>1. Topic</span>
          <ChevronRight className="h-4 w-4 text-[#9fb0be]" />
          <span className={`rounded-full px-3 py-1.5 font-medium ${categoryId && !subcategoryId ? "bg-[#102a43] text-white" : "bg-[#e9ece7] text-[#486581]"}`}>2. Area</span>
          <ChevronRight className="h-4 w-4 text-[#9fb0be]" />
          <span className={`rounded-full px-3 py-1.5 font-medium ${subcategoryId ? "bg-[#102a43] text-white" : "bg-[#e9ece7] text-[#486581]"}`}>3. Answer</span>
        </div>

        {!categoryId && (
          <section className="mt-8">
            <h2 className="mb-4 font-serif text-2xl font-semibold">What do you need help with?</h2>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoriesLoading
                ? Array.from({ length: 6 }).map((_, i) => <div className="h-36 animate-pulse rounded-2xl bg-[#e9ece7]" key={i} />)
                : categories?.map(category => (
                  <button type="button" onClick={() => selectCategory(category.id)} key={category.id} className="group min-w-0 rounded-2xl border border-[#102a43]/10 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#b8891d]/35 hover:shadow-lg hover:shadow-[#102a43]/5">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#e9ece7] text-[#b8891d]"><CircleHelp className="h-4 w-4" /></span>
                    <span className="mt-5 flex items-center justify-between gap-3"><span><strong className="block break-words font-serif text-lg [overflow-wrap:anywhere]">{category.name}</strong><span className="mt-1 block break-words text-sm text-[#5c7590] [overflow-wrap:anywhere]">{category.description}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-[#a3b3c0] group-hover:text-[#b8891d]" /></span>
                  </button>
                ))}
            </div>
          </section>
        )}

        {categoryId && !subcategoryId && (
          <section className="mt-8">
            <button type="button" onClick={() => selectCategory(null)} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#486581] hover:text-[#102a43]"><ArrowLeft className="h-4 w-4" />All help topics</button>
            <div className="min-w-0 overflow-hidden rounded-2xl border border-[#102a43]/10 bg-white p-6 sm:p-8">
              <div className="flex min-w-0 items-start gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e9ece7] text-[#b8891d]"><BookOpenCheck className="h-5 w-5" /></span><div className="min-w-0"><p className="break-words text-xs font-bold uppercase tracking-[.14em] text-[#b8891d] [overflow-wrap:anywhere]">{selectedCategory?.name}</p><h2 className="mt-1 break-words font-serif text-3xl font-semibold [overflow-wrap:anywhere]">Choose a focused area</h2></div></div>
              <div className="mt-7 grid min-w-0 gap-3 sm:grid-cols-2">
                {subcategoriesLoading
                  ? Array.from({ length: 4 }).map((_, i) => <div className="h-20 animate-pulse rounded-xl bg-[#e9ece7]" key={i} />)
                  : subcategories?.map(subcategory => (
                    <button type="button" key={subcategory.id} onClick={() => selectSubcategory(subcategory.id)} className="group flex min-w-0 items-start gap-3 rounded-xl border border-[#102a43]/10 p-4 text-left transition-colors hover:border-[#b8891d]/35 hover:bg-[#fdfbf4]">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e9ece7] text-xs font-bold text-[#b8891d]">{subcategory.name.slice(0, 1)}</span><span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]"><strong className="block break-words text-sm [overflow-wrap:anywhere]">{subcategory.name}</strong><span className="mt-1 block break-words text-xs text-[#5c7590] [overflow-wrap:anywhere]">{subcategory.description || "Find guidance and next steps."}</span></span><ChevronRight className="h-4 w-4 text-[#a3b3c0] group-hover:text-[#b8891d]" />
                    </button>
                  ))}
              </div>
            </div>
          </section>
        )}

        {subcategoryId && (
          <section className="mt-8">
            <button type="button" onClick={() => selectSubcategory(null)} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#486581] hover:text-[#102a43]"><ArrowLeft className="h-4 w-4" />Back to {selectedCategory?.name}</button>
            <div className="grid min-w-0 gap-7 lg:grid-cols-[.8fr_1.2fr]">
              <aside className="min-w-0 rounded-2xl bg-[#102a43] p-6 text-white"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#e8c569]">Now exploring</p><h2 className="mt-2 font-serif text-3xl font-semibold">{selectedSubcategory?.name}</h2><p className="mt-4 text-sm leading-6 text-white/70">Select the question that best reflects what you need to know.</p><div className="mt-8 border-t border-white/15 pt-5"><p className="text-sm font-medium text-[#e8c569]">No answer fits?</p><Link href="/submit"><Button variant="outline" className="mt-3 w-full border-white/20 bg-white/10 text-white hover:bg-white hover:text-[#102a43]">Submit a request <MessageSquarePlus className="ml-2 h-4 w-4" /></Button></Link></div></aside>
              <div className="min-w-0 overflow-hidden rounded-2xl border border-[#102a43]/10 bg-white p-5 sm:p-7">
                <h3 className="font-serif text-2xl font-semibold">Common questions</h3>
                {showingCachedQuestions && <p className="mt-2 rounded-lg border border-[#b8891d]/20 bg-[#fff8e5] px-3 py-2 text-xs leading-5 text-[#684f18]" role="status">Showing saved answers. Reconnect to refresh this guide.</p>}
                <div className="relative mt-5"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7e97aa]" /><input type="search" value={questionSearch} onChange={event => setQuestionSearch(event.target.value)} placeholder="Search questions or answers" aria-label="Search questions or answers" className="w-full min-w-0 rounded-xl border border-[#102a43]/12 bg-[#f8faf9] py-3 pl-10 pr-4 text-sm text-[#102a43] outline-none transition-colors placeholder:text-[#8aa0b1] focus:border-[#b8891d]/55 focus:ring-2 focus:ring-[#b8891d]/15" /></div>
                <div
                  className="relative mt-5 overscroll-y-contain space-y-3"
                  aria-busy={questionsLoading || isRefreshingQuestions}
                  aria-live="polite"
                  onTouchStart={handleQuestionListTouchStart}
                  onTouchMove={handleQuestionListTouchMove}
                  onTouchEnd={handleQuestionListTouchEnd}
                  onTouchCancel={handleQuestionListTouchEnd}
                >
                  <div
                    className={`flex items-center justify-center gap-2 overflow-hidden text-xs font-semibold text-[#5c7590] transition-[height,opacity] duration-200 motion-reduce:transition-none ${pullDistance || isRefreshingQuestions ? "h-9 opacity-100" : "h-0 opacity-0"}`}
                    style={{ height: pullDistance ? `${Math.max(36, pullDistance * 0.45)}px` : undefined }}
                    role="status"
                    aria-live="polite"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 text-[#b8891d] ${isRefreshingQuestions ? "animate-spin" : ""} motion-reduce:animate-none`} />
                    {isRefreshingQuestions ? "Refreshing answers…" : pullDistance >= 64 ? "Release to refresh" : "Pull to refresh"}
                  </div>
                  {questionsLoading && !availableQuestions
                    ? Array.from({ length: 3 }).map((_, i) => (
                      <div className="min-w-0 rounded-xl border border-[#102a43]/10 bg-[#f8faf9] p-4" key={i} aria-hidden="true">
                        <div className="flex min-w-0 items-center gap-3"><div className="h-5 w-5 shrink-0 animate-pulse rounded-full bg-[#dce5e8] motion-reduce:animate-none" /><div className="h-4 min-w-0 flex-1 animate-pulse rounded-full bg-[#dce5e8] motion-reduce:animate-none" /></div>
                        <div className="mt-4 space-y-2 pl-8"><div className="h-3 w-full animate-pulse rounded-full bg-[#e3eaeb] motion-reduce:animate-none" /><div className="h-3 w-4/5 animate-pulse rounded-full bg-[#e3eaeb] motion-reduce:animate-none" /></div>
                      </div>
                    ))
                    : filteredQuestions.length > 0 ? filteredQuestions.map(question => (
                      <div key={question.id} className={`overflow-hidden rounded-xl border transition-colors ${questionId === question.id ? "border-[#b8891d]/35 bg-[#fdfbf4]" : "border-[#102a43]/10"}`}>
                        <button type="button" onClick={() => openQuestion(question.id)} className="flex w-full min-w-0 items-start gap-3 p-4 text-left"><HelpCircle className={`h-5 w-5 shrink-0 ${questionId === question.id ? "text-[#b8891d]" : "text-[#7e97aa]"}`} /><span className="min-w-0 flex-1 break-words text-left font-medium text-[#102a43] [overflow-wrap:anywhere]">{question.question}</span><ChevronRight className={`h-4 w-4 text-[#7e97aa] transition-transform ${questionId === question.id ? "rotate-90" : ""}`} /></button>
                        {questionId === question.id && (
                          <div className="min-w-0 max-w-full overflow-hidden border-t border-[#b8891d]/15 px-4 py-4 text-base font-medium leading-8 text-[#35556f] sm:px-6 sm:py-5 sm:text-lg sm:leading-9 lg:pl-12">
                            <div className="rounded-xl border border-[#3f617d] bg-[#102f4b] p-4 leading-7 text-white shadow-lg shadow-[#102f4b]/15 sm:p-5 sm:leading-8">
                              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{question.answer}</p>
                            </div>
                            <PhotoGallery question={question} onOpenPhoto={openViewer} />
                            {(relatedLoading || Boolean(relatedQuestions?.length)) && (
                              <section className="mt-5 min-w-0 max-w-full overflow-hidden rounded-xl border border-[#102a43]/10 bg-white/70 p-3.5 text-sm sm:p-4" aria-label="Related answers">
                                <button type="button" onClick={() => setRelatedExpanded(expanded => !expanded)} aria-expanded={relatedExpanded} className="group flex w-full min-w-0 items-center gap-2 rounded-lg p-1 text-left transition-colors hover:bg-[#fdfbf4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8891d]/40">
                                  <BookOpenCheck className="h-4 w-4 shrink-0 text-[#b8891d]" /><span className="min-w-0 flex-1"><span className="block font-serif text-sm font-semibold text-[#102a43]">Related answers</span><span className="mt-0.5 block text-[11px] leading-4 text-[#7e97aa]">{relatedExpanded ? "Hide related guidance" : "Tap to see related guidance"}</span></span><ChevronRight className={`h-4 w-4 shrink-0 text-[#a3b3c0] transition-transform duration-200 group-hover:text-[#b8891d] ${relatedExpanded ? "rotate-90" : ""}`} />
                                </button>
                                <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${relatedExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                                  <div className="min-h-0 overflow-hidden">
                                    <div className="mt-3 space-y-2">
                                      {relatedLoading
                                        ? Array.from({ length: 2 }).map((_, index) => <div className="h-14 animate-pulse rounded-lg bg-[#e9ece7]" key={index} />)
                                        : relatedQuestions?.map(related => (
                                          <button type="button" key={related.id} onClick={() => openRelatedQuestion(related)} className="group flex w-full min-w-0 items-start gap-2.5 rounded-lg border border-[#102a43]/10 bg-white p-2.5 text-left transition-colors hover:border-[#b8891d]/35 hover:bg-[#fdfbf4] hover:shadow-sm hover:shadow-[#102a43]/5"><span className="min-w-0 flex-1"><strong className="block min-w-0 break-words text-xs font-semibold text-[#486581] sm:text-sm [overflow-wrap:anywhere]">{related.question}</strong><span className="mt-0.5 block truncate text-[10px] text-[#8aa0b1] sm:text-[11px]">{related.categoryName} · {related.subcategoryName}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-[#a3b3c0] transition-transform group-hover:translate-x-0.5 group-hover:text-[#b8891d]" /></button>
                                        ))}
                                    </div>
                                  </div>
                                </div>
                              </section>
                            )}
                            <div className="mt-4 flex flex-wrap items-center gap-3"><CheckCircle2 className="h-4 w-4 text-[#5b9279]" /><span className="text-xs font-semibold text-[#35556f]">Was this information helpful?</span><Link href="/submit" className="text-xs font-bold text-[#b8891d] hover:underline sm:ml-auto">Need more help</Link></div>
                          </div>
                        )}
                      </div>
                    )) : <div className="rounded-xl border border-dashed border-[#102a43]/12 bg-[#f8faf9] px-4 py-8 text-center"><p className="font-serif text-lg font-semibold text-[#102a43]">No matching questions</p><p className="mt-1 text-sm text-[#5c7590]">Try a different keyword or search phrase.</p></div>}
                </div>
              </div>
            </div>
          </section>
        )}

        {guidanceError && <section className="mt-8 rounded-2xl border border-[#bf616a]/20 bg-[#fff7f7] p-6 text-center"><p className="font-serif text-2xl font-semibold text-[#8a2f36]">The help guide is unavailable right now.</p><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8a4b52]">Please try again shortly, or send a request directly to the campus team.</p><Link href="/submit"><Button className="mt-5 bg-[#102a43] text-white hover:bg-[#163b5c]">Send a request</Button></Link></section>}
        {!guidanceError && guidanceEmpty && <section className="mt-8 rounded-2xl border border-dashed border-[#102a43]/18 bg-white p-7 text-center"><p className="font-serif text-2xl font-semibold text-[#102a43]">No guidance has been added here yet.</p><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#5c7590]">Send your question directly to the campus team and they will be able to help.</p><Link href="/submit"><Button variant="outline" className="mt-5 border-[#102a43]/18 text-[#102a43] hover:bg-[#e9ece7]">Submit a request</Button></Link></section>}
      </main>

      <Button type="button" size="icon" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className={`fixed bottom-5 right-4 z-30 h-11 w-11 rounded-full bg-[#102a43] text-white shadow-lg shadow-[#102a43]/20 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#173f5f] focus-visible:ring-2 focus-visible:ring-[#b8891d]/60 motion-reduce:transition-none md:hidden ${showBackToTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"}`} aria-label="Back to top" aria-hidden={!showBackToTop} tabIndex={showBackToTop ? 0 : -1}><ArrowUp className="h-5 w-5" /></Button>

      <Dialog open={Boolean(viewerPhoto)} onOpenChange={open => { if (!open) closeViewer(); }}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-hidden border-0 bg-[#102a43] p-3 text-white [&_[data-slot=dialog-close]]:!bg-[#d9414e] [&_[data-slot=dialog-close]]:!text-white [&_[data-slot=dialog-close]]:opacity-100 [&_[data-slot=dialog-close]]:shadow-md [&_[data-slot=dialog-close]]:hover:!bg-[#b72e3b] [&_[data-slot=dialog-close]]:focus-visible:ring-2 [&_[data-slot=dialog-close]]:focus-visible:ring-white sm:p-5">
          <DialogTitle className="sr-only">{viewerPhoto?.alt ?? "Supporting photo"}</DialogTitle>
          <div className="absolute top-3 left-3 z-10 flex items-center gap-1 rounded-full border border-white/15 bg-[#061c30]/90 p-1 shadow-lg sm:top-5 sm:left-5" aria-label="Image zoom controls">
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8 rounded-full text-white hover:bg-white/15 hover:text-white" onClick={() => setViewerZoom(zoom => Math.max(MIN_ZOOM, Number((zoom - ZOOM_STEP).toFixed(2))))} disabled={viewerZoom <= MIN_ZOOM} aria-label="Zoom out"><Minus className="h-4 w-4" /></Button>
            <span className="min-w-12 text-center text-xs font-semibold tabular-nums text-white" aria-live="polite">{zoomPercent}%</span>
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8 rounded-full text-white hover:bg-white/15 hover:text-white" onClick={() => setViewerZoom(zoom => Math.min(MAX_ZOOM, Number((zoom + ZOOM_STEP).toFixed(2))))} disabled={viewerZoom >= MAX_ZOOM} aria-label="Zoom in"><Plus className="h-4 w-4" /></Button>
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8 rounded-full text-white hover:bg-white/15 hover:text-white" onClick={resetViewerTransform} disabled={viewerZoom === MIN_ZOOM && viewerPosition.x === 0 && viewerPosition.y === 0} aria-label="Reset zoom"><RotateCcw className="h-3.5 w-3.5" /></Button>
          </div>
          <div
            className="max-h-[82vh] min-h-[18rem] overflow-hidden rounded-lg pt-9 sm:pt-10 touch-none select-none"
            onWheel={handleViewerWheel}
            onPointerDown={handleViewerPointerDown}
            onPointerMove={handleViewerPointerMove}
            onPointerUp={handleViewerPointerUp}
            onPointerCancel={handleViewerPointerUp}
            aria-label="Image interaction area. Use plus or minus to zoom, arrow keys to move, mouse wheel to zoom, drag to move, or pinch on touch screens."
          >
            {viewerPhoto && <img src={viewerPhoto.imageUrl} alt={viewerPhoto.alt} draggable={false} style={{ transform: `translate3d(${viewerPosition.x}px, ${viewerPosition.y}px, 0) scale(${viewerZoom})`, transformOrigin: "center center" }} className="mx-auto max-h-[76vh] max-w-full cursor-grab rounded-lg object-contain will-change-transform active:cursor-grabbing" />}
          </div>
        </DialogContent>
      </Dialog>
    </PublicLayout>
  );
}
