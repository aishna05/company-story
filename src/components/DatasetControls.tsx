import { useState } from "react";
import type { ChangeEvent } from "react";
import { Download, RotateCcw } from "lucide-react";
import { serializeOriginalFilings } from "../data/datasetDownload";
import { parseDatasetEnvelope } from "../data/filingsSchema";
import type { RawFilingsDataset } from "../domain/filingsTypes";

const maximumUploadBytes = 10 * 1024 * 1024;

function downloadName(dataset: RawFilingsDataset): string {
  const company =
    typeof dataset.company === "string" ? dataset.company : "company";
  const slug =
    company
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "company";
  const isSynthetic =
    typeof dataset.note === "string" &&
    /synthetic|fictional|made up/i.test(dataset.note);
  return `${slug}${isSynthetic ? "-synthetic" : ""}-filings.json`;
}

interface DatasetControlsProps {
  dataset: RawFilingsDataset | null;
  activeFileName: string;
  canReset: boolean;
  onUpload: (dataset: RawFilingsDataset, fileName: string) => void;
  onReset: () => void;
}

function errorMessage(error: unknown): string {
  if (error instanceof SyntaxError) {
    return "This file is not valid JSON. Check its syntax and try again.";
  }
  if (error instanceof Error) {
    return `The JSON must contain a filings array. ${error.message}`;
  }
  return "The selected file could not be read as a filings dataset.";
}

export function DatasetControls({
  dataset,
  activeFileName,
  canReset,
  onUpload,
  onReset,
}: DatasetControlsProps) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloadMessage, setDownloadMessage] = useState("");

  async function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    setUploadError(null);
    if (!file) return;
    if (file.size === 0) {
      setUploadError("The selected file is empty.");
      return;
    }
    if (file.size > maximumUploadBytes) {
      setUploadError("Files must be 10 MiB or smaller.");
      return;
    }

    try {
      const text = await file.text();
      const input: unknown = JSON.parse(text);
      const parsed = parseDatasetEnvelope(input);
      onUpload(parsed, file.name);
      setDownloadMessage("");
    } catch (error) {
      setUploadError(errorMessage(error));
    }
  }

  function downloadDataset(): void {
    if (!dataset) return;
    const blob = new Blob([serializeOriginalFilings(dataset)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = downloadName(dataset);
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setDownloadMessage(
      "The complete dataset was prepared for download, including all original rows.",
    );
  }

  return (
    <section
      aria-labelledby="dataset-controls-title"
      className="story-card mt-10 rounded-2xl border border-forest/10 bg-white p-5 shadow-[0_8px_28px_rgba(41,37,64,0.05)] sm:mt-12 sm:p-7"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">Bring your own data</p>
        <h2
          id="dataset-controls-title"
          className="mt-2 font-sans text-2xl font-semibold text-forest sm:text-3xl"
        >
          Upload or download JSON
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/60">
          Files are parsed and analyzed in this browser only. The original
          record values are preserved; no backend upload occurs.
        </p>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="filings-upload"
            className="block text-xs font-semibold uppercase tracking-[0.08em] text-forest/55"
          >
            Choose a JSON file · 10 MiB maximum
          </label>
          <input
            id="filings-upload"
            type="file"
            accept=".json,application/json"
            onChange={(event) => void handleFileChange(event)}
            className="mt-2 block w-full cursor-pointer rounded-lg border border-forest/15 bg-ivory/50 text-sm text-forest file:mr-3 file:border-0 file:bg-forest file:px-3 file:py-2.5 file:font-medium file:text-white hover:file:bg-forest/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            aria-describedby="upload-help upload-error"
          />
          <p id="upload-help" className="mt-2 text-xs leading-5 text-forest/50">
            Expected shape: an object containing a <code>filings</code> array.
          </p>
          <p
            id="upload-error"
            role={uploadError ? "alert" : undefined}
            className={`mt-2 min-h-5 text-sm ${
              uploadError ? "text-rose-800" : "text-forest/60"
            }`}
          >
            {uploadError ?? `Current dataset: ${activeFileName}`}
          </p>
          {canReset && (
            <button
              type="button"
              onClick={onReset}
              className="mt-2 inline-flex items-center gap-2 rounded-lg border border-forest/15 px-3 py-2 text-sm font-medium text-forest hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Restore bundled synthetic dataset
            </button>
          )}
        </div>

        <div className="min-w-0 border-t border-forest/10 pt-5 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-forest/55">
            Original dataset
          </p>
          <p className="mt-2 text-sm leading-6 text-forest/65">
            Download the active dataset as JSON. Duplicate rows, revisions,
            missing values, and original units are included.
          </p>
          <button
            type="button"
            onClick={downloadDataset}
            disabled={!dataset}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download size={16} aria-hidden="true" />
            Download complete JSON
          </button>
          <p
            className="mt-2 min-h-5 text-xs leading-5 text-forest/55"
            role="status"
            aria-live="polite"
          >
            {downloadMessage}
          </p>
        </div>
      </div>
    </section>
  );
}
