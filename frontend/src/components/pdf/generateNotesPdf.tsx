import { pdf } from "@react-pdf/renderer";
import type { NotesResponse } from "../../types/NotesResponse";
import { NotesPDF } from "./NotesPdf";

export function generateNotesPdf(notes: NotesResponse): Promise<Blob> {
  return pdf(<NotesPDF notes={notes} />).toBlob();
}
