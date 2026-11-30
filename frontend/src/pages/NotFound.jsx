import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center p-4 text-center">
      <div>
        <h1 className="text-6xl">Page not found</h1>
        <p className="mt-2 text-zinc-400">That address doesn’t exist in EstateFlow.</p>
        <Link to="/dashboard" className="mt-6 inline-block font-semibold text-lime hover:underline">
          Go to the dashboard
        </Link>
      </div>
    </div>
  );
}
