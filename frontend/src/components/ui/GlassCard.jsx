export default function GlassCard({ interactive = false, className = "", children, ...props }) {
  return (
    <div className={`glass p-5 ${interactive ? "depth" : ""} ${className}`} {...props}>
      {children}
    </div>
  );
}
