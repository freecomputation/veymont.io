"use client";

// A root-layout failure cannot rely on the shared layout or provider being usable.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="en"><body><main role="alert">
    <h1>Veymont is temporarily unavailable.</h1>
    <p>Please try loading the page again. A failed page load does not confirm whether a previous submission succeeded.</p>
    <button type="button" onClick={reset}>Try again</button>
  </main></body></html>;
}
