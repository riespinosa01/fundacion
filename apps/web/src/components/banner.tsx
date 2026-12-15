import { contenidoProvisional } from "@/content/site";

export function PlaceholderBanner({ texto }: { texto: string }) {
  if (!contenidoProvisional) return null;
  return (
    <div role="note" className="bg-warning-soft px-4 py-2 text-center text-sm text-ink">
      {texto}
    </div>
  );
}
