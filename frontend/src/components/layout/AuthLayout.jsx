import { Home } from "lucide-react";

/** Shared shell for the Login and Register screens. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      <div className="animate-drift pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full border-[3px] border-ember/40 shadow-[0_0_120px_20px_rgba(255,138,61,0.18)]" />
      <div className="animate-drift pointer-events-none absolute -bottom-52 -left-32 h-[30rem] w-[30rem] rounded-full border border-cyan/25" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime text-ink-950">
            <Home size={20} strokeWidth={2.5} />
          </span>
          <span className="font-display text-3xl font-bold uppercase tracking-wide text-white">EstateFlow AI</span>
        </div>

        <div className="glass p-8">
          <h1 className="text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        <p className="mt-6 text-center text-sm text-zinc-400">{footer}</p>
      </div>
    </div>
  );
}
