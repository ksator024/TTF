import type { OutputViewProps } from "@/core/registry/types";

export function BeispielView({ rendering }: OutputViewProps) {
  return (
    <div className="rounded-xl border p-4" data-adapter={rendering.adapterId}>
      <p>{rendering.text}</p>
      {rendering.actions.length > 0 && (
        <div className="mt-3 flex gap-2">
          {rendering.actions.map((a) => (
            <span key={a.id} className="rounded-full border px-3 py-1 text-sm">
              {a.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
