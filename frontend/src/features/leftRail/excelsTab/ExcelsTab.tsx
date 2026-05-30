import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { WorkbookDisplay, WorkbookFile } from "../../../shared/api/types";
import { deleteWorkbook } from "../api";

type ExcelsTabProps = {
  onFilesSelected?: (files: File[]) => void;
  workbooks?: WorkbookFile[];
};

const EMPTY_WORKBOOKS: WorkbookFile[] = [];

export function ExcelsTab({ onFilesSelected, workbooks = EMPTY_WORKBOOKS }: ExcelsTabProps) {
  const initialWorkbookIds = workbooks.map((workbook) => workbook.id);
  const knownWorkbookIdsRef = useRef<Set<string>>(new Set(initialWorkbookIds));
  const [scopedIds, setScopedIds] = useState<Set<string>>(() => new Set(initialWorkbookIds));
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workbookRows = workbooks.map(mapWorkbookFileToDisplay).filter((workbook) => !deletedIds.has(workbook.id));
  const workbookRowIds = new Set(workbookRows.map((workbook) => workbook.id));
  const scopedCount = Array.from(scopedIds).filter((id) => workbookRowIds.has(id)).length;

  useEffect(() => {
    const nextWorkbookIds = new Set(workbooks.map((workbook) => workbook.id));
    setScopedIds((current) => {
      const next = new Set(current);
      let changed = false;
      for (const id of nextWorkbookIds) {
        if (!knownWorkbookIdsRef.current.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      for (const id of next) {
        if (!nextWorkbookIds.has(id)) {
          next.delete(id);
          changed = true;
        }
      }
      return changed ? next : current;
    });
    knownWorkbookIdsRef.current = nextWorkbookIds;
  }, [workbooks]);

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 0) {
      onFilesSelected?.(files);
    }
    event.target.value = "";
  }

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

  async function handleDeleteWorkbook(id: string) {
    setDeleteError(null);
    setDeletingIds((current) => new Set(current).add(id));
    try {
      await deleteWorkbook(id);
      setDeletedIds((current) => new Set(current).add(id));
      setScopedIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete source.");
    } finally {
      setDeletingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <div>
      <div className="rail-section-heading">
        <h2>Sources</h2>
      </div>
      <p className="scope-status">{scopedCount === 0 ? "Scoped to current chat" : `${scopedCount} source scoped`}</p>
      {deleteError ? (
        <p className="rail-error" role="alert">
          {deleteError}
        </p>
      ) : null}
      <div className="rail-list">
        {workbookRows.length === 0 ? (
          <p className="rail-empty-state">No sources uploaded</p>
        ) : (
          workbookRows.map((workbook) => (
            <div className="rail-row rail-row--source" key={workbook.id}>
              <label className="source-scope-toggle">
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
              <button
                aria-label={`Delete source ${workbook.name}`}
                className="source-delete-button"
                disabled={deletingIds.has(workbook.id)}
                onClick={() => void handleDeleteWorkbook(workbook.id)}
                title={deletingIds.has(workbook.id) ? "Deleting source" : "Delete source"}
                type="button"
              >
                <Trash2 aria-hidden="true" size={16} />
              </button>
            </div>
          ))
        )}
      </div>
      <div className="excels-upload-row">
        <input
          accept=".xlsx,.xlsm,.xls"
          aria-label="Select workbook files"
          className="visually-hidden-file-input"
          multiple
          onChange={handleFileInputChange}
          ref={fileInputRef}
          type="file"
        />
        <button
          aria-label="Upload workbook"
          className="upload-button"
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

export function mapWorkbookFileToDisplay(file: WorkbookFile): WorkbookDisplay {
  const structure = file.structure;
  const sheetCount = Array.isArray(structure?.sheets) ? structure.sheets.length : 0;

  return {
    id: file.id,
    name: file.display_name,
    status: deriveWorkbookStatus(file),
    sheetCount
  };
}

function deriveWorkbookStatus(file: WorkbookFile): WorkbookDisplay["status"] {
  if (file.status === "processing") {
    return "processing";
  }

  if (file.status === "scoped") {
    return "scoped";
  }

  if (file.latest_version?.original_path || file.latest_version?.checksum) {
    return "uploaded";
  }

  return "uploaded";
}
