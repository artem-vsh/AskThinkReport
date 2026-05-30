from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class FileVersionPaths:
    original: Path
    structure: Path
    lineage_markdown: Path
    lineage_json: Path
    questions: Path
    answers: Path
    dependency_issues: Path


@dataclass(frozen=True)
class RunPaths:
    scope: Path
    status: Path
    exchange: Path
    preview: Path
    analysis_results: Path
    final: Path
    reflection: Path
    versions_dir: Path
    visuals_dir: Path


class ArtifactStore:
    def __init__(self, root: str | Path) -> None:
        self.root = Path(root)

    def file_version_paths(self, file_id: str, file_version_id: str) -> FileVersionPaths:
        base = self.root / "files" / file_id / "versions" / file_version_id
        base.mkdir(parents=True, exist_ok=True)
        return FileVersionPaths(
            original=base / "original.xlsx",
            structure=base / "structure.json",
            lineage_markdown=base / "lineage.md",
            lineage_json=base / "lineage.json",
            questions=base / "questions.json",
            answers=base / "answers.json",
            dependency_issues=base / "dependency_issues.json",
        )

    def run_paths(self, run_id: str) -> RunPaths:
        base = self.root / "runs" / run_id
        versions_dir = base / "versions"
        visuals_dir = base / "visuals"
        versions_dir.mkdir(parents=True, exist_ok=True)
        visuals_dir.mkdir(parents=True, exist_ok=True)
        return RunPaths(
            scope=base / "scope.json",
            status=base / "status.md",
            exchange=base / "exchange.json",
            preview=base / "preview.md",
            analysis_results=base / "analysis_results.json",
            final=base / "final.md",
            reflection=base / "reflection.json",
            versions_dir=versions_dir,
            visuals_dir=visuals_dir,
        )

    def visual_dir(self, run_id: str, visual_id: str) -> Path:
        path = self.run_paths(run_id).visuals_dir / visual_id
        path.mkdir(parents=True, exist_ok=True)
        return path
