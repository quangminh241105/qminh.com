"use client";

type MoveButtonsProps = {
  index: number;
  count: number;
  label: string;
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
};

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const buttonClassName =
  "border-2 border-black bg-white px-2 py-1 font-mono text-xs font-black text-black hover:bg-[#ffe600] disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer";

export default function MoveButtons({ index, count, label, disabled, onMove }: MoveButtonsProps) {
  return (
    <span className="inline-flex shrink-0 gap-1">
      <button
        type="button"
        disabled={disabled || index === 0}
        onClick={() => onMove(index, index - 1)}
        className={buttonClassName}
        aria-label={`Move ${label} earlier`}
        title="Move earlier"
      >
        ↑
      </button>
      <button
        type="button"
        disabled={disabled || index === count - 1}
        onClick={() => onMove(index, index + 1)}
        className={buttonClassName}
        aria-label={`Move ${label} later`}
        title="Move later"
      >
        ↓
      </button>
    </span>
  );
}
