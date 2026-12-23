interface EmptyStateProps {
  title: string;
  description: string;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={`rounded-xl border border-dashed border-forest/15 bg-ivory/70 text-center ${
        compact ? "px-4 py-6" : "px-6 py-10"
      }`}
    >
      <p className="font-medium text-forest">{title}</p>
      <p className="mt-1.5 text-sm leading-6 text-forest/55">{description}</p>
    </div>
  );
}
