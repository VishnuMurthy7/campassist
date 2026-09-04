import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { relatedKeywords } from "./db";
import { applyViewerDrag, applyViewerPan, applyViewerPinchZoom, applyViewerZoom } from "../client/src/pages/Help";

const source = (relativePath: string) => readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("public Q&A enhancements", () => {
  it("extracts deduplicated meaningful words while excluding generic guidance words", () => {
    expect(relatedKeywords("How do I submit a scholarship request? Scholarship documents are needed.")).toEqual(["submit", "scholarship", "request", "documents"]);
    expect(relatedKeywords("This campus help answer explains what you need.")).toEqual(["explains"]);
  });

  it("adds a college-scoped related-question catalog procedure", () => {
    const router = source("./routers.ts");
    const database = source("./db.ts");

    expect(router).toContain("relatedQuestions: publicProcedure");
    expect(router).toContain("getRelatedPublicKnowledgeBaseEntries(input.collegeId, input.questionId)");
    expect(database).toContain("slice(0, 2)");
    expect(database).toContain("eq(categories.collegeId, collegeId)");
  });

  it("executes viewer zoom, pan, drag, wheel, and pinch transitions within bounds", () => {
    expect(applyViewerZoom(1, 0.25)).toBe(1.25);
    expect(applyViewerZoom(3, 0.25)).toBe(3);
    expect(applyViewerZoom(1, -0.25)).toBe(1);
    expect(applyViewerPan({ x: 0, y: 0 }, "ArrowRight")).toEqual({ x: 24, y: 0 });
    expect(applyViewerPan({ x: 24, y: 0 }, "ArrowDown", true)).toEqual({ x: 24, y: 48 });
    expect(applyViewerDrag({ x: 10, y: -5 }, { x: 100, y: 100 }, { x: 135, y: 72 })).toEqual({ x: 45, y: -33 });
    expect(applyViewerPinchZoom(1, 100, 150)).toBe(1.5);
    expect(applyViewerPinchZoom(2.9, 100, 200)).toBe(3);
  });

  it("keeps Q&A photos in-app with close, Back, bounded zoom, related answers, and request help", () => {
    const help = source("../client/src/pages/Help.tsx");

    expect(help).toContain("<Dialog open={Boolean(viewerPhoto)}");
    expect(help).toContain("window.history.pushState");
    expect(help).toContain('window.addEventListener("popstate", closeOnBack)');
    expect(help).toContain("const MIN_ZOOM = 1");
    expect(help).toContain("const MAX_ZOOM = 3");
    expect(help).toContain('aria-label="Zoom in"');
    expect(help).toContain('aria-label="Zoom out"');
    expect(help).toContain('aria-label="Reset zoom"');
    expect(help).toContain("setViewerZoom(MIN_ZOOM)");
    expect(help).toContain('event.key === "+"');
    expect(help).toContain("applyViewerPan(position, event.key, event.shiftKey)");
    expect(help).toContain("onWheel={handleViewerWheel}");
    expect(help).toContain("onPointerDown={handleViewerPointerDown}");
    expect(help).toContain("onPointerMove={handleViewerPointerMove}");
    expect(help).toContain("pinchDistanceRef");
    expect(help).toContain("touch-none select-none");
    expect(help).toContain("[&_[data-slot=dialog-close]]:!bg-[#d9414e]");
    expect(help).toContain("Related answers");
    expect(help).toContain("trpc.catalog.relatedQuestions.useQuery");
    expect(help).toContain('href="/submit"');
    expect(help).toContain('min-w-0 max-w-full overflow-x-hidden');
    expect(help).toContain('w-full min-w-0 items-start gap-3 p-4 text-left');
    expect(help).toContain('break-words text-left font-medium');
    expect(help).toContain('whitespace-pre-wrap break-words [overflow-wrap:anywhere]');
    expect(help).toContain('aria-busy={questionsLoading || isRefreshingQuestions}');
    expect(help).toContain('min-w-0 rounded-xl border border-[#102a43]/10 bg-[#f8faf9] p-4');
    expect(help).toContain('animate-pulse rounded-full bg-[#dce5e8] motion-reduce:animate-none');
    expect(help).toContain('animate-pulse rounded-full bg-[#e3eaeb] motion-reduce:animate-none');
    expect(help).toContain('min-w-0 max-w-full overflow-hidden rounded-xl');
    expect(help).toContain('px-4 py-4 text-base font-medium leading-8 text-[#35556f] sm:px-6 sm:py-5 sm:text-lg sm:leading-9 lg:pl-12');
    expect(help).toContain('bg-[#102f4b] p-4 leading-7 text-white shadow-lg shadow-[#102f4b]/15 sm:p-5 sm:leading-8');
    expect(help).toContain('rounded-xl border border-[#3f617d] bg-[#102f4b] p-4 leading-7 text-white');
    expect(help).toContain('shadow-lg shadow-[#102f4b]/15');
    expect(help).toContain('break-words text-xs font-semibold text-[#486581] sm:text-sm [overflow-wrap:anywhere]');
    expect(help).toContain('text-[11px] leading-4 text-[#7e97aa]');
    expect(help).toContain('flex flex-wrap items-center gap-3');
    expect(help).toContain('min-w-0 overflow-hidden rounded-2xl border border-[#102a43]/10 bg-white p-6');
    expect(help).toContain('break-words font-serif text-3xl font-semibold [overflow-wrap:anywhere]');
    expect(help).toContain('aria-expanded={relatedExpanded}');
    expect(help).toContain('Tap to see related guidance');
    expect(help).toContain('hover:shadow-sm hover:shadow-[#102a43]/5');
    expect(help).toContain('group-hover:translate-x-0.5');
    expect(help).toContain('transition-[grid-template-rows,opacity] duration-200 ease-out');
    expect(help).toContain('grid-rows-[1fr] opacity-100');
    expect(help).toContain('grid-rows-[0fr] opacity-0');
    expect(help).toContain('motion-reduce:animate-none');
    expect(help).toContain('const [questionSearch, setQuestionSearch] = useState("");');
    expect(help).toContain('const normalizedQuestionSearch = questionSearch.trim().toLowerCase();');
    expect(help).toContain('`${question.question} ${question.answer}`.toLowerCase().includes(normalizedQuestionSearch)');
    expect(help).toContain('type="search"');
    expect(help).toContain('aria-label="Search questions or answers"');
    expect(help).toContain('No matching questions');
    expect(help).toContain('campassist:questions:${college.id}:${subcategoryId}');
    expect(help).toContain('window.localStorage.getItem(questionCacheKey)');
    expect(help).toContain('window.localStorage.setItem(questionCacheKey, JSON.stringify(questions))');
    expect(help).toContain('Showing saved answers. Reconnect to refresh this guide.');
    expect(help).toContain('if (id !== null) setQuestionSearch("")');
    expect(help).toContain('const [isRefreshingQuestions, setIsRefreshingQuestions] = useState(false);');
    expect(help).toContain('const [pullDistance, setPullDistance] = useState(0);');
    expect(help).toContain('const pullStartYRef = useRef<number | null>(null);');
    expect(help).toContain('await refetchQuestions();');
    expect(help).toContain('onTouchStart={handleQuestionListTouchStart}');
    expect(help).toContain('onTouchMove={handleQuestionListTouchMove}');
    expect(help).toContain('onTouchEnd={handleQuestionListTouchEnd}');
    expect(help).toContain('pullDistance >= 64');
    expect(help).toContain('Release to refresh');
    expect(help).toContain('Refreshing answers…');
    expect(help).toContain('overscroll-y-contain');
    expect(help).toContain('window.scrollY > 480');
    expect(help).toContain('window.scrollTo({ top: 0, behavior: "smooth" })');
    expect(help).toContain('aria-label="Back to top"');
    expect(help).toContain('md:hidden');
    expect(help).toContain('hover:-translate-y-0.5 hover:bg-[#173f5f]');
    expect(help).toContain('transition-all duration-200 ease-out');
    expect(help).toContain('translate-y-0 opacity-100');
    expect(help).toContain('pointer-events-none translate-y-2 opacity-0');
    expect(help).toContain('aria-hidden={!showBackToTop}');
    expect(help).toContain('pushHelpStep');
    expect(help).toContain('campassistHelpStep');
    expect(help).toContain('suppressNextHelpBackRef');
    expect(help).toContain('viewerBackNavigationRef');
    expect(help).toContain('const wasProgrammaticBack = viewerBackNavigationRef.current;');
    expect(help).toContain('if (wasProgrammaticBack) suppressNextHelpBackRef.current = true;');
    expect(help).toContain('window.addEventListener("popstate", handleHelpBack)');
    expect(help).not.toContain('target="_blank"');
  });
});
