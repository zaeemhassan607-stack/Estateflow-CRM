import GlassCard from "./GlassCard";
import PageHeader from "./PageHeader";

/** Honest stand-in for a page that is built in a later phase. No fake data. */
export default function PlaceholderPage({ title, description, planned = [] }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <GlassCard className="max-w-2xl">
        <h2 className="text-xl">Not built yet</h2>
        <p className="mt-1 text-sm text-zinc-400">This page is planned for a later phase. It will include:</p>
        <ul className="mt-4 space-y-2 text-sm text-zinc-300">
          {planned.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime" />
              {item}
            </li>
          ))}
        </ul>
      </GlassCard>
    </>
  );
}
