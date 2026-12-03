export function LoadingState({ message = 'Memuat data...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" />
      <p className="text-muted" style={{ marginBottom: 0 }}>
        {message}
      </p>
    </div>
  );
}
