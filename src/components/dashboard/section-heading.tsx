type SectionHeadingProps = {
  id: string;
  title: string;
  subtitle?: string;
};

export function SectionHeading({ id, title, subtitle }: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 id={id} className="text-base font-semibold tracking-[-0.02em] text-text">
          {title}
        </h2>
        {subtitle ? <p className="mt-1 text-xs text-text-subtle">{subtitle}</p> : null}
      </div>
    </div>
  );
}