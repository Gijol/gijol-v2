import { ChevronDown, Plus, X } from 'lucide-react';
import { PenCheck } from '@components/brand/pen';
import type { PastTerm } from '@features/graduation/plan/past-terms';
import type { PlanCourse, PlanSlot, PlanTerm } from '@features/graduation/plan/plan';
import { cn } from '@/lib/utils';

export const slotDomId = (id: string) => `slot-${id.replace(/[^\w-]/g, '_')}`;

const slotText = ({ label, credit }: PlanSlot) => (credit > 0 ? `${label} ${credit}학점` : label);

function Slot({
  slot,
  termId,
  selected,
  preview,
  onSelect,
  onRemove,
}: {
  slot: PlanSlot;
  termId: string;
  selected: boolean;
  preview: PlanCourse | null;
  onSelect: (slot: PlanSlot) => void;
  onRemove: (slot: PlanSlot) => void;
}) {
  if (slot.course)
    return (
      <li className="border-border flex min-h-12 items-center border-b">
        <span className="text-primary min-w-0 flex-1 py-2 leading-snug font-bold">{slot.course.courseName}</span>
        <button
          type="button"
          id={slotDomId(slot.id)}
          aria-label={`${slot.course.courseName} 빼기`}
          onClick={() => onRemove(slot)}
          className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-lg transition-[background-color,color,transform] duration-150 active:scale-[0.97]"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </li>
    );

  return (
    <li>
      <button
        type="button"
        id={slotDomId(slot.id)}
        aria-label={`${termId} ${slotText(slot)} 과목 고르기`}
        aria-pressed={selected}
        onClick={() => onSelect(slot)}
        className={cn(
          'flex min-h-12 w-full touch-manipulation items-center gap-2 rounded-lg border px-3 py-2 text-left leading-snug transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-ui-out)] active:scale-[0.98]',
          selected
            ? 'border-primary bg-accent'
            : 'border-input text-muted-foreground hover:border-primary hover:bg-accent border-dashed',
        )}
      >
        {/* 고르기 전에는 연필로 적어 둔 것처럼 보인다. */}
        <span className="min-w-0 flex-1">{selected && preview ? preview.courseName : slot.label}</span>
        {slot.credit > 0 && !(selected && preview) && <span className="shrink-0 text-sm">{slot.credit}학점</span>}
        <Plus aria-hidden="true" className="text-primary size-4 shrink-0" />
      </button>
    </li>
  );
}

export function SemesterPlan({
  terms,
  activeTerm,
  onActiveTermChange,
  selectedId,
  preview,
  onSelect,
  onRemove,
}: {
  terms: PlanTerm[];
  /** 휴대폰에서는 한 학기씩 본다. */
  activeTerm: string;
  onActiveTermChange: (id: string) => void;
  selectedId: string | null;
  preview: PlanCourse | null;
  onSelect: (slot: PlanSlot) => void;
  onRemove: (slot: PlanSlot) => void;
}) {
  return (
    <section aria-labelledby="plan-title">
      <h2 id="plan-title" className="mb-3 text-lg font-bold">
        남은 학기
      </h2>
      {terms.length > 1 && (
        <div className="scrollbar-hide mb-3 flex gap-1 overflow-x-auto md:hidden">
          {terms.map((term) => (
            <button
              key={term.id}
              type="button"
              aria-pressed={term.id === activeTerm}
              onClick={() => onActiveTermChange(term.id)}
              className={cn(
                'h-11 min-w-16 shrink-0 touch-manipulation rounded-lg border px-4 transition-colors duration-150',
                term.id === activeTerm
                  ? 'border-primary bg-accent text-primary font-bold'
                  : 'text-muted-foreground bg-muted border-transparent',
              )}
            >
              {term.id}
            </button>
          ))}
        </div>
      )}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {terms.map((term) => (
          <section
            key={term.id}
            aria-labelledby={`term-${term.id}`}
            className={cn('border-border rounded-xl border p-4', term.id !== activeTerm && 'max-md:hidden')}
          >
            <h3 id={`term-${term.id}`} className="mb-3 flex items-baseline gap-2">
              <strong className={cn('text-xl', terms.length > 1 && 'max-md:sr-only')}>{term.id}</strong>
              <span className="text-muted-foreground text-sm">{term.credits}학점</span>
            </h3>
            <ul className="space-y-1.5">
              {term.slots.map((slot) => (
                <Slot
                  key={slot.id}
                  slot={slot}
                  termId={term.id}
                  selected={slot.id === selectedId}
                  preview={preview}
                  onSelect={onSelect}
                  onRemove={onRemove}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

export function PastTerms({ terms }: { terms: PastTerm[] }) {
  return (
    <section aria-labelledby="past-terms-title">
      <h2 id="past-terms-title" className="mb-2 text-lg font-bold">
        지난 학기
      </h2>
      <ul className="border-border divide-border divide-y border-y">
        {terms.map((term) => (
          <li key={term.id}>
            <details className="group">
              <summary className="hover:bg-muted flex min-h-12 items-center gap-3 px-2 transition-colors [&::-webkit-details-marker]:hidden">
                <strong className="min-w-20 shrink-0">{term.label}</strong>
                <span className="text-muted-foreground flex-1 text-sm">{term.credits}학점</span>
                {term.inProgress ? (
                  <span className="text-sm">수강 중</span>
                ) : (
                  (term.regular || term.credits > 0) && <PenCheck label="이수함" />
                )}
                <ChevronDown
                  aria-hidden="true"
                  className="text-muted-foreground size-5 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <ul className="grid gap-x-8 px-2 pt-1 pb-4 sm:max-lg:grid-cols-2">
                {term.courses.map((course, index) => (
                  <li key={`${course.courseCode}-${index}`} className="flex gap-3 py-1 text-sm">
                    <span className="min-w-0 flex-1">{course.courseName}</span>
                    <span className="text-muted-foreground shrink-0">{course.credit}학점</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
