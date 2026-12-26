import { useId, type ComponentProps } from "react";

interface TextFieldProps extends Omit<ComponentProps<"input">, "id" | "className"> {
  label: string;
}

export function TextField({ label, ...input }: TextFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-700">
        {label}
      </label>
      <input id={id} {...input} className="min-h-11 w-full rounded-md border border-stone-400 bg-white px-3 text-base placeholder:text-stone-500 sm:text-sm" />
    </div>
  );
}
