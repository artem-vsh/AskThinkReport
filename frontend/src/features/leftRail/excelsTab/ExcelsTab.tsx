import { Plus } from "lucide-react";
import { useState } from "react";
import { listWorkbookFiles, uploadWorkbook } from "../api";

const workbooks = [
  { id: "na", name: "North America messy workbook", status: "Scoped to current chat", sheetCount: 18 },
  { id: "emea", name: "EMEA working file", status: "Available", sheetCount: 11 }
];

export function ExcelsTab() {
  void listWorkbookFiles;
  void uploadWorkbook;
  const [scopedIds, setScopedIds] = useState<Set<string>>(new Set());
  const scopedCount = scopedIds.size;

  function toggleWorkbook(id: string) {
    setScopedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div>
      <div className="rail-section-heading">
        <h2>Excels</h2>
        <button aria-label="Upload workbook" className="upload-button" type="button">
          <Plus size={18} />
        </button>
      </div>
      <p className="scope-status">{scopedCount === 0 ? "Scoped to current chat" : `${scopedCount} workbook scoped`}</p>
      <div className="rail-list">
        {workbooks.map((workbook) => (
          <label className="rail-row" key={workbook.id}>
            <input
              checked={scopedIds.has(workbook.id)}
              onChange={() => toggleWorkbook(workbook.id)}
              type="checkbox"
              aria-label={workbook.name}
            />
            <span>
              <span className="rail-row__title">{workbook.name}</span>
              <span className="rail-row__meta">
                {workbook.status} · {workbook.sheetCount} sheets
              </span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
