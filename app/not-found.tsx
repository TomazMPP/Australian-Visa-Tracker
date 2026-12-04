import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="font-mono text-sm text-ink-3">404</p>
      <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-ink">
        That page does not exist
      </h1>
      <p className="mt-3 text-ink-2">
        The visa or category you are looking for was not found. It may have
        been renamed by Home Affairs.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-xl bg-accent px-5 py-2.5 font-medium text-white transition-transform active:scale-[0.98]"
      >
        Search all visas
      </Link>
    </div>
  );
}
