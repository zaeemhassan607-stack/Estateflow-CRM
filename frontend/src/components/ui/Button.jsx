const VARIANTS = {
  primary: "bg-lime text-ink-950 hover:bg-lime-soft shadow-glow",
  secondary: "border border-white/15 bg-white/5 text-white hover:bg-white/10",
  ghost: "text-zinc-300 hover:bg-white/5 hover:text-white",
};

export default function Button({ variant = "primary", className = "", loading = false, children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}
