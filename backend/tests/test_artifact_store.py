from app.storage.artifacts import ArtifactStore


def test_file_version_paths_are_stable(tmp_path) -> None:
    paths = ArtifactStore(tmp_path).file_version_paths("file_1", "fv_1")

    assert paths.original.parent.exists()
    assert paths.original == tmp_path / "files/file_1/versions/fv_1/original.xlsx"
    assert paths.structure == tmp_path / "files/file_1/versions/fv_1/structure.json"
    assert paths.lineage_markdown == tmp_path / "files/file_1/versions/fv_1/lineage.md"
    assert paths.lineage_json == tmp_path / "files/file_1/versions/fv_1/lineage.json"
    assert paths.questions == tmp_path / "files/file_1/versions/fv_1/questions.json"
    assert paths.answers == tmp_path / "files/file_1/versions/fv_1/answers.json"
    assert paths.dependency_issues == tmp_path / "files/file_1/versions/fv_1/dependency_issues.json"


def test_run_paths_and_visual_dir_are_stable(tmp_path) -> None:
    store = ArtifactStore(tmp_path)
    paths = store.run_paths("run_1")
    visual_dir = store.visual_dir("run_1", "visual_1")

    assert paths.scope.parent.exists()
    assert paths.versions_dir.exists()
    assert paths.visuals_dir.exists()
    assert paths.scope == tmp_path / "runs/run_1/scope.json"
    assert paths.status == tmp_path / "runs/run_1/status.md"
    assert paths.exchange == tmp_path / "runs/run_1/exchange.json"
    assert paths.preview == tmp_path / "runs/run_1/preview.md"
    assert paths.analysis_results == tmp_path / "runs/run_1/analysis_results.json"
    assert paths.final == tmp_path / "runs/run_1/final.md"
    assert paths.reflection == tmp_path / "runs/run_1/reflection.json"
    assert paths.versions_dir == tmp_path / "runs/run_1/versions"
    assert paths.visuals_dir == tmp_path / "runs/run_1/visuals"
    assert visual_dir == tmp_path / "runs/run_1/visuals/visual_1"
    assert visual_dir.exists()
