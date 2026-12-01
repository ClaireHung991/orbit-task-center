import Image from "next/image";
import { hasSupabaseConfig } from "@/lib/config";
import { signIn } from "./actions";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const configured = hasSupabaseConfig();
  return (
    <main className="login-page">
      <section className="card login-card">
        <Image src="/favicon.png" width="48" height="48" alt="Orbit Saturn" />
        <h1>Welcome to Orbit</h1>
        <p className="sub">Your space to focus, plan, and move forward.</p>
        {error && (
          <p role="alert">
            Sign-in could not be completed. Only the configured owner can access
            Orbit.
          </p>
        )}
        {configured ? (
          <form action={signIn}>
            <button className="btn primary" type="submit">
              Continue with Google
            </button>
          </form>
        ) : (
          <p role="status">
            Orbit is not configured yet. Complete the local setup before signing
            in.
          </p>
        )}
      </section>
    </main>
  );
}
