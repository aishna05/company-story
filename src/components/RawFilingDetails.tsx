import { useState } from "react";
import type { RawCompanyDataset } from "../domain/types";
import { findRawFiling } from "../data/rawFiling";
import { JsonDownload } from "./JsonDownload";

interface RawFilingDetailsProps {
  rawDataset: RawCompanyDataset;
  filingId: string;
  label?: string;
}

const maxVisibleCharacters = 16_000;

export function RawFilingDetails({
  rawDataset,
  filingId,
  label = "View original filing JSON",
}: RawFilingDetailsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rawFiling = findRawFiling(rawDataset, filingId);
  const serializedFiling =
    isOpen && rawFiling ? JSON.stringify(rawFiling, null, 2) : null;
  const isTruncated =
    serializedFiling !== null &&
    serializedFiling.length > maxVisibleCharacters;

  return (
    <details
      className="mt-3 rounded-lg border border-forest/10 bg-white/70 px-3 py-2"
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-forest/75 outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-gold">
        {label} · {filingId}
      </summary>
      {isOpen && rawFiling && serializedFiling && (
        <div className="mt-3">
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-md bg-ivory p-3 font-mono text-xs leading-5 text-forest/80">
            {isTruncated
              ? `${serializedFiling.slice(0, maxVisibleCharacters)}\n…`
              : serializedFiling}
          </pre>
          {isTruncated && (
            <div className="mt-2 text-xs leading-5 text-forest/55">
              This record is long, so only the first {maxVisibleCharacters}{" "}
              characters are shown. Download the complete original dataset to
              inspect it in full.
              <div className="mt-2 w-fit">
                <JsonDownload
                  compact
                  label="Download complete original dataset"
                />
              </div>
            </div>
          )}
        </div>
      )}
      {isOpen && !rawFiling && (
        <div className="mt-3 text-sm leading-6 text-forest/60">
          The raw filing was not found in the loaded dataset. Download the{" "}
          original JSON to inspect the available records.
          <div className="mt-2 w-fit">
            <JsonDownload compact label="Download original JSON" />
          </div>
        </div>
      )}
    </details>
  );
}
