const LINE_WIDTHS = ["w-1/3", "w-3/4", "w-1/2", "w-2/3", "w-2/5"];

/** Shows that work is going on, without pretending to know how far along it is. */
export function DraftingSlip() {
  return (
    <div role="status" className="screen-enter bg-white p-7">
      <p className="text-2xl font-semibold">Writing the prescription…</p>
      <p className="mt-1 text-stone-700">Reading the whole conversation first, because later words can change earlier ones.</p>
      <div aria-hidden className="mt-7 space-y-5">
        {LINE_WIDTHS.map((width, index) => (
          <div key={width} className={`${width} ink-line h-2.5 rounded-full bg-pen`} style={{ animationDelay: `${index * 220}ms` }} />
        ))}
      </div>
    </div>
  );
}
