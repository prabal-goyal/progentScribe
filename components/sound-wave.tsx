/** Loud speech reaches about this level, so it fills the full height. */
const FULL_LEVEL = 0.15;

/** The last few seconds of sound, so the doctor can see that they are being heard. */
export function SoundWave({ levels }: { levels: number[] }) {
  return (
    <div aria-hidden className="flex h-20 items-center justify-end gap-[3px] overflow-hidden">
      {levels.map((level, index) => (
        <span
          key={index}
          className="w-1 shrink-0 rounded-full bg-red-700 transition-[height] duration-100"
          style={{ height: `${Math.max(6, Math.min(1, Math.sqrt(level / FULL_LEVEL)) * 100)}%` }}
        />
      ))}
    </div>
  );
}
