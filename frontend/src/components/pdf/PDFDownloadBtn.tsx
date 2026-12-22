import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { NotesResponse } from "../../types/NotesResponse";

interface Props {
  notes: NotesResponse;
}

const buildPdfFileName = (title: string) => {
  const normalized = title
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const shortTitle = normalized.split(" ").filter(Boolean).slice(0, 4).join("_").slice(0, 36);
  return `${shortTitle || "notes"}_Notes.pdf`;
};

export function PDFDownloadButton({ notes }: Props) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (isGenerating) return;

    setIsGenerating(true);
    try {
      const { generateNotesPdf } = await import("./generateNotesPdf");
      const pdfBlob = await generateNotesPdf(notes);
      const downloadUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = buildPdfFileName(notes.title);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (error) {
      console.error("Failed to generate notes PDF:", error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={isGenerating}
      className={`inline-flex h-11 items-center gap-2 px-3 sm:px-4 rounded-xl transition-all font-medium text-xs sm:text-sm whitespace-nowrap shrink-0 ${
        isGenerating
          ? "bg-white/5 text-gray-500 cursor-not-allowed"
          : "bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 hover:text-purple-300 shadow-lg shadow-purple-500/5"
      }`}
    >
      {isGenerating ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
          <span className="hidden sm:inline">Generating...</span>
        </>
      ) : (
        <>
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Download PDF</span>
          <span className="sm:hidden">PDF</span>
        </>
      )}
    </button>
  );
}
