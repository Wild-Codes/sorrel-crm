export function Loading() {
  return <p className="muted">Loading...</p>;
}

// Renders nothing while there is no error, so it can be given a query's or mutation's error as is.
export function ErrorMessage({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p className="error" role="alert">
      {error.message}
    </p>
  );
}
