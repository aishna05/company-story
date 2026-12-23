import { AlertCircle } from "lucide-react";

interface ErrorStateProps {
  title: string;
  message: string;
  details?: string;
}

export function ErrorState({ title, message, details }: ErrorStateProps) {
  return (
    <section
      role="alert"
      aria-labelledby="error-state-title"
      className="mx-auto max-w-3xl rounded-2xl border border-rose-900/15 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          size={21}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-rose-800"
        />
        <div>
          <h1
            id="error-state-title"
            className="font-serif text-2xl text-forest sm:text-3xl"
          >
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-forest/65">{message}</p>
          {details && (
            <details className="mt-5 text-sm text-forest/60">
              <summary className="w-fit cursor-pointer rounded-sm font-medium outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-gold">
                Technical details
              </summary>
              <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ivory p-4 font-mono text-xs leading-5">
                {details}
              </pre>
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
