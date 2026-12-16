import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="grid min-h-[60dvh] place-items-center px-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold">No existe</h1>
        <p className="mt-2 text-muted">La ficha que buscas no existe o fue eliminada.</p>
        <Link href="/" className="mt-4 inline-block text-primary hover:underline">Volver al inicio</Link>
      </div>
    </main>
  );
}
