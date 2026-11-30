export default function PageHeader({ title, description, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-xl text-sm text-zinc-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}
