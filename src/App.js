import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen,
  FileText,
  Highlighter,
  Share2,
  Upload,
  X,
} from 'lucide-react';

const STORAGE_KEY = 'smart-reader-data';

function loadStoredData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { files: [], activeFileId: null };
    const parsed = JSON.parse(raw);
    return {
      files: Array.isArray(parsed.files) ? parsed.files : [],
      activeFileId: parsed.activeFileId ?? null,
    };
  } catch {
    return { files: [], activeFileId: null };
  }
}

function saveStoredData(files, activeFileId) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ files, activeFileId })
  );
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getFileType(name) {
  const lower = name.toLowerCase();
  if (lower.endsWith('.md')) return 'md';
  if (lower.endsWith('.txt')) return 'txt';
  return null;
}

function getSelectionOffsets(container) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    return null;
  }

  const range = selection.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) {
    return null;
  }

  const preRange = document.createRange();
  preRange.selectNodeContents(container);
  preRange.setEnd(range.startContainer, range.startOffset);

  const start = preRange.toString().length;
  const text = range.toString().trim();
  if (!text) return null;

  return { start, end: start + range.toString().length, text };
}

function applyHighlightAtOffsets(container, start, end) {
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    null
  );

  let charIndex = 0;
  let startNode = null;
  let startOffset = 0;
  let endNode = null;
  let endOffset = 0;

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const len = node.textContent.length;

    if (!startNode && charIndex + len > start) {
      startNode = node;
      startOffset = start - charIndex;
    }
    if (!endNode && charIndex + len >= end) {
      endNode = node;
      endOffset = end - charIndex;
      break;
    }
    charIndex += len;
  }

  if (!startNode || !endNode) return false;

  try {
    const range = document.createRange();
    range.setStart(startNode, startOffset);
    range.setEnd(endNode, endOffset);
    const mark = document.createElement('mark');
    mark.className = 'reader-mark';
    mark.dataset.highlight = 'true';
    range.surroundContents(mark);
    return true;
  } catch {
    return false;
  }
}

function restoreHighlights(container, highlights) {
  if (!container || !highlights?.length) return;

  const sorted = [...highlights].sort((a, b) => b.start - a.start);
  sorted.forEach((h) => {
    applyHighlightAtOffsets(container, h.start, h.end);
  });
}

function renderPlainTextWithHighlights(content, highlights) {
  if (!highlights?.length) {
    return content;
  }

  const sorted = [...highlights].sort((a, b) => a.start - b.start);
  const nodes = [];
  let cursor = 0;

  sorted.forEach((h, i) => {
    if (h.start > cursor) {
      nodes.push(
        <span key={`t-${i}-pre`}>{content.slice(cursor, h.start)}</span>
      );
    }
    nodes.push(
      <mark key={`h-${h.id}`} className="reader-mark" data-highlight="true">
        {content.slice(h.start, h.end)}
      </mark>
    );
    cursor = h.end;
  });

  if (cursor < content.length) {
    nodes.push(<span key="t-tail">{content.slice(cursor)}</span>);
  }

  return nodes;
}

function App() {
  const initial = loadStoredData();
  const [files, setFiles] = useState(initial.files);
  const [activeFileId, setActiveFileId] = useState(initial.activeFileId);
  const [tooltip, setTooltip] = useState(null);
  const [notification, setNotification] = useState(null);

  const contentRef = useRef(null);
  const scrollSaveTimer = useRef(null);
  const fileInputRef = useRef(null);
  const selectionRef = useRef(null);

  const activeFile = files.find((f) => f.id === activeFileId) ?? null;

  useEffect(() => {
    saveStoredData(files, activeFileId);
  }, [files, activeFileId]);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(null), 2500);
    return () => clearTimeout(timer);
  }, [notification]);

  const updateFile = useCallback((fileId, updater) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, ...updater(f) } : f))
    );
  }, []);

  const handleFileUpload = (e) => {
    const uploaded = Array.from(e.target.files ?? []);
    e.target.value = '';

    uploaded.forEach((file) => {
      const type = getFileType(file.name);
      if (!type) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        const content = ev.target?.result;
        if (typeof content !== 'string') return;

        const newFile = {
          id: generateId(),
          name: file.name,
          type,
          content,
          highlights: [],
          scrollPercent: 0,
        };

        setFiles((prev) => [...prev, newFile]);
        setActiveFileId(newFile.id);
      };
      reader.readAsText(file);
    });
  };

  const handleSelectFile = (fileId) => {
    setTooltip(null);
    window.getSelection()?.removeAllRanges();
    setActiveFileId(fileId);
  };

  const handleRemoveFile = (e, fileId) => {
    e.stopPropagation();
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== fileId);
      if (activeFileId === fileId) {
        setActiveFileId(next.length ? next[next.length - 1].id : null);
      }
      return next;
    });
  };

  const handleScroll = () => {
    const el = contentRef.current;
    if (!el || !activeFileId) return;

    const maxScroll = el.scrollHeight - el.clientHeight;
    const percent = maxScroll > 0 ? (el.scrollTop / maxScroll) * 100 : 0;

    clearTimeout(scrollSaveTimer.current);
    scrollSaveTimer.current = setTimeout(() => {
      updateFile(activeFileId, () => ({ scrollPercent: percent }));
    }, 200);
  };

  const restoreScroll = useCallback(() => {
    const el = contentRef.current;
    if (!el || !activeFile?.scrollPercent) return;

    const maxScroll = el.scrollHeight - el.clientHeight;
    el.scrollTop = (activeFile.scrollPercent / 100) * maxScroll;
  }, [activeFile?.scrollPercent]);

  useEffect(() => {
    if (!activeFile || !contentRef.current) return undefined;

    const el = contentRef.current;

    if (activeFile.type === 'md') {
      restoreHighlights(el, activeFile.highlights);
    }

    const raf = requestAnimationFrame(() => {
      restoreScroll();
    });

    return () => cancelAnimationFrame(raf);
  }, [activeFile?.id, activeFile?.content, activeFile?.highlights, activeFile?.type, restoreScroll]);

  const handleMouseUp = () => {
    const container = contentRef.current;
    if (!container || !activeFile) {
      setTooltip(null);
      return;
    }

    const offsets = getSelectionOffsets(container);
    if (!offsets) {
      setTooltip(null);
      selectionRef.current = null;
      return;
    }

    const selection = window.getSelection();
    if (!selection?.rangeCount) return;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    selectionRef.current = offsets;
    setTooltip({
      x: rect.left + rect.width / 2 - containerRect.left + container.scrollLeft,
      y: rect.top - containerRect.top + container.scrollTop - 48,
    });
  };

  const handleHighlight = () => {
    const offsets = selectionRef.current;
    if (!offsets || !activeFileId) return;

    const newHighlight = {
      id: generateId(),
      start: offsets.start,
      end: offsets.end,
    };

    updateFile(activeFileId, (f) => ({
      highlights: [...(f.highlights ?? []), newHighlight],
    }));

    if (activeFile?.type === 'md' && contentRef.current) {
      applyHighlightAtOffsets(
        contentRef.current,
        offsets.start,
        offsets.end
      );
    }

    window.getSelection()?.removeAllRanges();
    setTooltip(null);
    selectionRef.current = null;
  };

  const handleShare = async () => {
    const offsets = selectionRef.current;
    if (!offsets?.text) return;

    try {
      await navigator.clipboard.writeText(offsets.text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = offsets.text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setNotification('선택한 문구가 복사되었습니다');
    window.getSelection()?.removeAllRanges();
    setTooltip(null);
    selectionRef.current = null;
  };

  const handleContentClick = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setTooltip(null);
      selectionRef.current = null;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-slate-200 bg-slate-900 text-white">
        <div className="border-b border-slate-700 p-5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-amber-400" />
            <h1 className="text-lg font-bold tracking-tight">Smart Reader</h1>
          </div>
          <p className="mt-1 text-xs text-slate-400">읽기 전용 · txt · md</p>
        </div>

        <div className="p-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-amber-400"
          >
            <Upload className="h-4 w-4" />
            파일 업로드
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4">
          {files.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-slate-500">
              업로드한 파일이 여기에 표시됩니다
            </p>
          ) : (
            <ul className="space-y-1">
              {files.map((file) => (
                <li key={file.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectFile(file.id)}
                    className={`group flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      activeFileId === file.id
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <FileText className="h-4 w-4 shrink-0 text-amber-400" />
                    <span className="min-w-0 flex-1 truncate">{file.name}</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => handleRemoveFile(e, file.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRemoveFile(e, file.id);
                      }}
                      className="shrink-0 rounded p-0.5 opacity-0 transition hover:bg-slate-600 group-hover:opacity-100"
                      aria-label="파일 삭제"
                    >
                      <X className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="relative flex min-w-0 flex-1 flex-col">
        {activeFile ? (
          <>
            <header className="shrink-0 border-b border-slate-200 bg-white px-8 py-4">
              <h2 className="text-xl font-semibold text-slate-900">
                {activeFile.name}
              </h2>
              <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium uppercase">
                  {activeFile.type}
                </span>
                {activeFile.scrollPercent > 0 && (
                  <span>
                    이어읽기 {activeFile.scrollPercent.toFixed(0)}%
                  </span>
                )}
                {(activeFile.highlights?.length ?? 0) > 0 && (
                  <span>하이라이트 {activeFile.highlights.length}개</span>
                )}
              </div>
            </header>

            <div
              ref={contentRef}
              className="relative flex-1 overflow-y-auto px-8 py-6"
              onScroll={handleScroll}
              onMouseUp={handleMouseUp}
              onClick={handleContentClick}
            >
              <article className="mx-auto max-w-3xl select-text">
                {activeFile.type === 'md' ? (
                  <div className="prose-reader">
                    <ReactMarkdown>{activeFile.content}</ReactMarkdown>
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap font-sans text-base leading-7 text-slate-700">
                    {renderPlainTextWithHighlights(
                      activeFile.content,
                      activeFile.highlights
                    )}
                  </pre>
                )}
              </article>

              {tooltip && (
                <div
                  className="pointer-events-auto absolute z-20 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-slate-200 bg-white px-1 py-1 shadow-lg"
                  style={{ left: tooltip.x, top: tooltip.y }}
                >
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleHighlight}
                    className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-yellow-50 hover:text-yellow-800"
                  >
                    <Highlighter className="h-3.5 w-3.5" />
                    하이라이트
                  </button>
                  <div className="h-4 w-px bg-slate-200" />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleShare}
                    className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    공유
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-slate-400">
            <BookOpen className="h-16 w-16 stroke-1" />
            <div className="text-center">
              <p className="text-lg font-medium text-slate-600">
                읽을 파일을 선택하세요
              </p>
              <p className="mt-1 text-sm">
                .txt 또는 .md 파일을 업로드하면 바로 읽을 수 있습니다
              </p>
            </div>
          </div>
        )}

        {notification && (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
            <div className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xl">
              {notification}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
