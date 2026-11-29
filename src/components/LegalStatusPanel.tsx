import { AlertTriangle, Archive, Clock, Info, Wrench } from 'lucide-react';
import type { ComponentType } from 'react';
import { ru } from '../i18n/ru';
import { DocumentNode, Source } from '../types/graph';

type Tone = 'amber' | 'sky' | 'rose' | 'slate';

interface LegalFlag {
  key: string;
  label: string;
  hint?: string;
  tone: Tone;
  Icon: ComponentType<{ className?: string }>;
}

const TONE_CLASSES: Record<Tone, string> = {
  amber: 'text-amber-700 dark:text-amber-300',
  sky: 'text-sky-700 dark:text-sky-300',
  rose: 'text-rose-700 dark:text-rose-300',
  slate: 'text-slate-600 dark:text-slate-300',
};

const ICON_CLASSES: Record<Tone, string> = {
  amber: 'text-amber-600 dark:text-amber-400',
  sky: 'text-sky-600 dark:text-sky-400',
  rose: 'text-rose-600 dark:text-rose-400',
  slate: 'text-slate-500 dark:text-slate-400',
};

export function getLegalFlags(node: DocumentNode, sources: Source[]): LegalFlag[] {
  const flags: LegalFlag[] = [];

  if (node.implementation_state === 'ожидает подзаконного акта') {
    flags.push({ key: 'pending', label: ru.legal.pendingBylaw, tone: 'amber', Icon: Wrench });
  } else if (node.implementation_state === 'частично реализован') {
    flags.push({ key: 'partial', label: ru.legal.partial, tone: 'slate', Icon: AlertTriangle });
  }

  const transition = sources.filter((s) => s.legal_status === 'Переходный период').length;
  if (transition > 0) {
    flags.push({ key: 'transition', label: ru.legal.transition(transition), tone: 'sky', Icon: Clock });
  }

  const repealed = sources.filter((s) => s.legal_status === 'Утратил силу').length;
  if (repealed > 0) {
    flags.push({
      key: 'repealed',
      label: ru.legal.repealed(repealed),
      hint: ru.legal.repealedHint,
      tone: 'rose',
      Icon: Archive,
    });
  }

  return flags;
}

interface LegalStatusPanelProps {
  node: DocumentNode;
  sources: Source[];
}

/** Compact “legal state” block for the Overview tab. Renders nothing when there is nothing to flag. */
export function LegalStatusPanel({ node, sources }: LegalStatusPanelProps) {
  const flags = getLegalFlags(node, sources);
  const note = node.legal_state_note?.trim();
  if (flags.length === 0 && !note) return null;

  return (
    <section
      aria-label={ru.legal.title}
      className="p-3.5 rounded-lg border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0D1117] space-y-2.5"
    >
      <h3 className="text-xs font-semibold text-stone-500 dark:text-slate-400">{ru.legal.title}</h3>

      {flags.length > 0 && (
        <ul className="space-y-1.5">
          {flags.map(({ key, label, hint, tone, Icon }) => (
            <li key={key} className="flex items-start gap-2 text-xs leading-relaxed">
              <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${ICON_CLASSES[tone]}`} />
              <span>
                <span className={`font-medium ${TONE_CLASSES[tone]}`}>{label}</span>
                {hint && <span className="block text-stone-500 dark:text-slate-400">{hint}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {note && (
        <div className="flex items-start gap-2 text-xs leading-relaxed text-stone-700 dark:text-slate-300 pt-2.5 border-t border-stone-200 dark:border-white/10">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-stone-400" />
          <span>
            <span className="block font-medium text-stone-500 dark:text-slate-400">
              {ru.legal.noteTitle}
            </span>
            {note}
          </span>
        </div>
      )}
    </section>
  );
}
