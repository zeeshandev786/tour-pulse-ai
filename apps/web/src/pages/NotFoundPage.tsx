import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 text-center">
      <p className="text-lg text-text">Page not found</p>
      <Link to="/" className="text-route underline">
        Go home
      </Link>
    </div>
  );
}
