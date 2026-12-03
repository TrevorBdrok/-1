import { LIFE_SITUATIONS } from '../services/searchSynonyms';
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ru } from '../i18n/ru';
import { documents } from '../services/knowledgeBase';
import {
  detectQuerySynonymHint,
  matchQueryWithSynonyms,
} from '../services/searchSynonyms';
import { DocumentNode } from '../types/graph';

interface SearchPaletteProps {
  open: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
}

const DEFAULT_IDS = [
  'doc-id-card',
  'doc-foreign-passport',
  'doc-birth-cert',
  'doc-reg-residence',
  'doc-real-estate-contract',
  'doc-pension-grant',
  'doc-ie-registration',
  'doc-admin-complaint',
];

export function SearchPalette({ open, onClose, onPick }: SearchPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const synonymHint = useMemo(() => detectQuerySynonymHint(query), [query]);

  const results = useMemo<DocumentNode[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      const defaults = DEFAULT_IDS.map((id) =>
        documents.find((d) => d.id === id)
      ).filter((d): d is DocumentNode => Boolean(d));
      return defaults.length > 0 ? defaults : documents.slice(0, 10);
    }

    const matches: Array<{ node: DocumentNode; rank: number }> = [];
    const lower = trimmed.toLowerCase();

    for (const node of documents) {
      const nameLower = node.name.toLowerCase();
      const shortLower = node.short_name.toLowerCase();
      if (shortLower.includes(lower) || nameLower.includes(lower)) {
        const rank = shortLower.startsWith(lower) || nameLower.startsWith(lower) ? 0 : 1;
        matches.push({ node, rank });
        continue;
      }

      const res = matchQueryWithSynonyms(trimmed, [
        node.name,
        node.short_name,
        node.description,
        node.legal_basis,
        ...(node.situations || []),
      ]);
      if (res.matched) {
        matches.push({ node, rank: 2 });
      }
    }

    matches.sort((a, b) => a.rank - b.rank || a.node.name.localeCompare(b.node.name, 'ru'));
    return matches.slice(0, 20).map((m) => m.node);
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleSelect = (id: string) => {
    onPick(id);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Поиск по атласу"
      className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 px-3 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-stone-200 dark:border-white/12 bg-white dark:bg-[#151B23] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-stone-200 dark:border-white/10">
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((idx) =>
                  results.length ? (idx + 1) % results.length : 0
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((idx) =>
                  results.length ? (idx - 1 + results.length) % results.length : 0
                );
              } else if (e.key === 'Enter' && results[activeIndex]) {
                e.preventDefault();
                handleSelect(results[activeIndex].id);
              }
            }}
            placeholder="Поиск документа, госоргана, жизненной ситуации..."
            className="flex-1 min-w-0 bg-transparent text-sm text-stone-900 dark:text-[#E6EDF3] placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистить поиск"
              className="p-1 rounded text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть поиск"
            className="px-2 py-1 text-[11px] font-medium rounded border border-stone-200 dark:border-white/12 text-stone-500 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
          >
            Esc
          </button>
        </div>

        {synonymHint && (
          <div className="px-3.5 py-1.5 text-[11px] bg-blue-50/70 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 border-b border-stone-200 dark:border-white/10">
            {synonymHint}
          </div>
        )}

        {query.trim() === '' && (
          <div className="px-3.5 py-2.5 flex flex-wrap gap-1.5 border-b border-stone-200 dark:border-white/10">
            {['прописка', 'ID-карта', 'пенсия', 'наследство'].map((hint) => (
              <button
                key={hint}
                type="button"
                onClick={() => setQuery(hint)}
                className="px-2.5 py-1 text-[11px] rounded-full border border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
              >
                {hint}
              </button>
            ))}
          </div>
        )}

        <div className="max-h-80 overflow-y-auto custom-scrollbar divide-y divide-stone-100 dark:divide-white/5">
          {results.length === 0 ? (
            <div className="px-4 py-6 space-y-3 text-center">
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Ничего не найдено по запросу «{query}». Попробуйте одну из ситуаций:
              </p>
              <div className="flex flex-col gap-1.5">
                {LIFE_SITUATIONS.slice(0, 4).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setQuery(s.keywords[0] ?? s.title)}
                    className="px-3 py-2 text-left text-xs rounded-lg border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/5 cursor-pointer"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            results.map((node, index) => {
              const isSelected = index === activeIndex;
              const categoryLabel = ru.categories[node.category] || node.category;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => handleSelect(node.id)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-500/15'
                      : 'hover:bg-stone-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-stone-900 dark:text-[#E6EDF3] truncate">
                      {node.name}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-slate-400 truncate mt-0.5">
                      {node.description}
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded border border-stone-200 dark:border-white/10 text-stone-600 dark:text-slate-300 bg-stone-50 dark:bg-[#0D1117]">
                    {categoryLabel}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
