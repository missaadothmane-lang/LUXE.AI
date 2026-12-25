type PageLoaderProps = {
  message?: string;
};

export default function PageLoader({
  message = "Loading...",
}: PageLoaderProps) {
  return (
    <main>
      <div className="container py-5 text-center">
        <div className="spinner-border text-dark" role="status">
          <span className="visually-hidden">{message}</span>
        </div>
        <p className="text-muted mt-3 mb-0">{message}</p>
      </div>
    </main>
  );
}
