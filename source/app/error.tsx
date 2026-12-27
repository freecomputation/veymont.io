"use client";

export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="prose wrap" role="alert">
    <p className="eyebrow">Veymont</p><h1>Temporarily unavailable.</h1>
    <p>This page could not load. If you just submitted an application or invitation code, check your account status before trying that action again.</p>
    <button className="button" type="button" onClick={reset}>Try loading the page again</button>
  </section>;
}
