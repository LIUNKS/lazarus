/**
 * Reserves the space of the stepper and one stage panel while the stage data loads (13-stage-tabs Requirement 5
 * criterion 2), in the layout of the loaded page: three tombstones, then one panel. `loading.tsx` uses it too.
 */
export function StageTabsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-10">
      <span className="sr-only">Loading the stages</span>
      <div aria-hidden="true" className="grid grid-cols-3 gap-2 sm:gap-5">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-24 animate-pulse rounded-t-[60px] rounded-b-sm border border-border bg-card sm:h-36 sm:rounded-t-[120px]" />
        ))}
      </div>
      <div aria-hidden="true" className="h-80 animate-pulse rounded-lg border border-border bg-card" />
    </div>
  );
}
