export default function Input({ label, id, className = "", ...props }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>
      <input id={id} className={`input ${className}`} {...props} />
    </label>
  );
}
