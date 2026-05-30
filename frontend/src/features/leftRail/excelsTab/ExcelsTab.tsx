import { Plus } from "lucide-react";
import { useState } from "react";
import type { WorkbookDisplay, WorkbookFile } from "../../../shared/api/types";

const backendFiles: WorkbookFile[] = [
  {
    id: "na",
    display_name: "North America messy workbook",
    latest_version: {
      id: "na-v1",
      status: "parsed",
      structure: { sheets: new Array(18).fill(null) }
    }
  },
  {
    id: "emea",
    display_name: "EMEA working file",
    latest_version: {
      id: "emea-v1",
      status: "uploaded",
      structure: { sheets: new Array(11).fill(null) }
    }
  }
];

export function ExcelsTab() {
  const [scopedIds, setScopedIds] = useState<Set<string>>(new Set());
  const scopedCount = scopedIds.size;
  const workbooks = backendFiles.map(mapWorkbookFileToDisplay);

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
      <div className="excels-upload-row">
        <button aria-label="Upload workbook" className="upload-button" type="button">
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

export function mapWorkbookFileToDisplay(file: WorkbookFile): WorkbookDisplay {
  const structure = file.latest_version?.structure ?? file.structure;
  const sheetCount = Array.isArray(structure?.sheets) ? structure.sheets.length : 0;

  return {
    id: file.id,
    name: file.display_name,
    status: normalizeWorkbookStatus(file.latest_version?.status),
    sheetCount
  };
}

function normalizeWorkbookStatus(status: string | undefined): WorkbookDisplay["status"] {
  if (status === "processing") {
    return "processing";
  }

  if (status === "parsed" || status === "uploaded" || status === "scoped") {
    return "uploaded";
  }

  return "uploaded";
}
