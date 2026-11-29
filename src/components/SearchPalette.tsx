import { CornerDownLeft, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ru } from '../i18n/ru';
import { NodeVisualIcon } from './icons/NodeVisualIcon';
import { documents, getSourcesByIds, relationships } from '../services/knowledgeBase';
import { detectQuerySynonymHint, SEARCH_SYNONYMS } from '../services/searchSynonyms';
import { DocumentNode } from '../types/graph';

interface SearchPaletteProps {
  open: boolean;
  onClose: () => void;
  onPick: (nodeId: string) => void;
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

interface IndexEntry {
  node: DocumentNode;
  name: string;
  short: string;
  body: string;
  nums: string;
  firstNum: string;
}

let indexCache: IndexEntry[] | null = null;
let hubCache: DocumentNode[] | null = null;

function getIndex(): IndexEntry[] {
  if (!indexCache) {
    indexCache = documents.map((node) => {
      const sources = getSourcesByIds(node.source_ids);
      return {
        node,
        name: norm(node.name),
        short: norm(node.short_name),
        nums: norm(sources.map((s) => s.document_number).join(' ')),
        firstNum: norm(sources[0]?.document_number ?? ''),
        body: norm(
          [
            node.description,
            node.legal_basis,
            ...node.situations,
            ...sources.map((s) => `${s.document_number} ${s.title}`),
          ].join(' ')
        ),
      };
    });
  }
  return indexCache;
}

function getHubs(): DocumentNode[] {
  if (!hubCache) {
    const deg = new Map<string, number>();
    for (const r of relationships) {
      deg.set(r.source_id, (deg.get(r.source_id) ?? 0) + 1);
      deg.set(r.target_id, (deg.get(r.target_id) ?? 0) + 1);
    }
    hubCache = [...documents]
      .sort((a, b) => (deg.get(b.id) ?? 0) - (deg.get(a.id) ?? 0))
      .slice(0, 8);
  }
  return hubCache;
}

// Generic legal words: optional and carry no weight ("закон 70" is about the number 70)
const STOPWORDS = new Set([
  'закон', 'закона', 'законы', 'кодекс', 'указ', 'пкм', 'пп', 'постановление', 'приказ', 'no', 'n', '№',
]);

const hasWholeNumber = (text: string, num: string) =>
  new RegExp(`(^|[^0-9])${num}([^0-9]|$)`).test(text);

function search(query: string): DocumentNode[] {
  const all = norm(query).split(/\s+/).filter(Boolean);
  if (all.length === 0) return getHubs();
  const rawq = norm(query).trim();
  const expansions = SEARCH_SYNONYMS.filter((e) =>
    e.triggers.some((t) => rawq.includes(norm(t)) || (rawq.length >= 3 && norm(t).startsWith(rawq)))
  ).flatMap((e) => e.expandsTo.map(norm));
  const meaningful = all.filter((t) => !STOPWORDS.has(t));
  const tokens = meaningful.length > 0 ? meaningful : all;
  const scored: Array<{ node: DocumentNode; score: number }> = [];
  for (const e of getIndex()) {
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      if (/^\d+$/.test(t)) {
        // numbers must match as whole numbers ("70" must not hit "170")
        if (hasWholeNumber(e.nums, t)) score += hasWholeNumber(e.firstNum, t) ? 20 : 12;
        else if (hasWholeNumber(e.name, t) || hasWholeNumber(e.short, t)) score += 6;
        else if (hasWholeNumber(e.body, t)) score += 1;
        else {
          ok = false;
          break;
        }
      } else if (e.name.startsWith(t)) score += 6;
      else if (e.name.includes(' ' + t)) score += 5;
      else if (e.name.includes(t)) score += 4;
      else if (e.short.includes(t)) score += 4;
      else if (e.body.includes(t)) score += 1;
      else {
        ok = false;
        break;
      }
    }
    // Everyday wording → registry wording (shared dictionary with the filter search)
    if (expansions.length > 0) {
      if (expansions.some((x) => e.name.startsWith(x))) {
        score += 20;
        ok = true;
      } else if (expansions.some((x) => e.name.includes(x) || e.short.includes(x))) {
        score += 14;
        ok = true;
      } else if (expansions.some((x) => e.body.includes(x))) {
        score += 3;
        ok = true;
      }
    }
    if (ok) scored.push({ node: e.node, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.node.name.localeCompare(b.node.name, 'ru'))
    .slice(0, 40)
    .map((x) => x.node);
}

export function SearchPalette({ open, onClose, onPick }: SearchPaletteProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const results = useMemo(() => (open ? search(query) : []), [open, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-idx="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const pick = (node: DocumentNode | undefined) => {
    if (!node) return;
    onPick(node.id);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(results[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/40 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Поиск по атласу"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#151B23] border border-stone-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 border-b border-stone-200 dark:border-white/10">
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={ru.ui.searchPlaceholder}
            className="flex-1 py-4 bg-transparent outline-none text-sm text-stone-900 dark:text-white placeholder:text-stone-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть поиск"
            className="p-1 rounded text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {detectQuerySynonymHint(query) && (
          <div className="px-4 pt-2.5 text-[11px] text-stone-500 dark:text-slate-400">
            {detectQuerySynonymHint(query)}
          </div>
        )}

        {query.trim() === '' && (
          <div className="px-4 pt-3 text-[11px] font-semibold text-stone-500 dark:text-slate-400">
            Ключевые узлы атласа
          </div>
        )}

        <ul ref={listRef} className="max-h-[52vh] overflow-y-auto custom-scrollbar p-2">
          {results.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-stone-500 dark:text-slate-400">
              Ничего не найдено. Попробуйте номер закона («№ 210») или часть названия.
            </li>
          ) : (
            results.map((node, i) => (
              <li key={node.id} data-idx={i}>
                <button
                  type="button"
                  onMouseMove={() => setActive(i)}
                  onClick={() => pick(node)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left cursor-pointer ${
                    i === active ? 'bg-blue-50 dark:bg-blue-500/12' : ''
                  }`}
                >
                  <NodeVisualIcon node={node} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-stone-900 dark:text-white truncate">
                      {node.name}
                    </span>
                    <span className="block text-[11px] text-stone-500 dark:text-slate-400 truncate">
                      {ru.categories[node.category]}
                    </span>
                  </span>
                  {i === active && <CornerDownLeft className="w-3.5 h-3.5 text-stone-400 shrink-0" />}
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="flex items-center gap-4 px-4 py-2 border-t border-stone-200 dark:border-white/10 text-[11px] text-stone-500 dark:text-slate-400">
          <span>↑↓ выбор</span>
          <span>Enter перейти</span>
          <span>Esc закрыть</span>
        </div>
      </div>
    </div>
  );
}
