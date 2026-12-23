import { useState } from "react";
import { ArrowDownToLine } from "lucide-react";
import {
  COMPANY_FILINGS_JSON_FILENAME,
  COMPANY_FILINGS_JSON_URL,
} from "../data/datasetDownload";

interface JsonDownloadProps {
  label?: string;
  compact?: boolean;
}

export function JsonDownload({
  label = "Download original JSON",
  compact = false,
}: JsonDownloadProps) {
  const [message, setMessage] = useState("");

  return (
    <div className="flex flex-col items-end gap-1">
      <a
        className={`inline-flex items-center gap-2 rounded-sm font-medium text-forest outline-none transition hover:text-gold focus-visible:ring-2 focus-visible:ring-gold ${
          compact ? "text-sm" : "rounded-lg border border-forest/15 bg-white px-4 py-2.5 text-sm"
        }`}
        href={COMPANY_FILINGS_JSON_URL}
        download={COMPANY_FILINGS_JSON_FILENAME}
        aria-label="Download original synthetic company filings JSON"
        onClick={() =>
          setMessage(
            `Download requested: ${COMPANY_FILINGS_JSON_FILENAME}. All original records are included.`,
          )
        }
      >
        <ArrowDownToLine size={16} aria-hidden="true" />
        {compact ? (
          <>
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">JSON</span>
          </>
        ) : (
          label
        )}
      </a>
      <span
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="max-w-64 text-right text-xs leading-5 text-forest/60"
      >
        {message}
      </span>
    </div>
  );
}
