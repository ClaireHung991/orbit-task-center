"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="login-page">
      <section className="card login-card">
        <h1>Orbit could not load</h1>
        <p>
          Check your connection and try again. Your saved data has not been
          replaced.
        </p>
        <button className="btn primary" onClick={reset}>
          Try again
        </button>
      </section>
    </main>
  );
}
