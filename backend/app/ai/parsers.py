import json
from typing import Any


class PromptOutputValidationError(ValueError):
    pass


def parse_prompt_output(schema_name: str, output_text: str) -> dict[str, Any]:
    try:
        payload = json.loads(output_text)
    except json.JSONDecodeError as error:
        raise PromptOutputValidationError(f"{schema_name} must be valid JSON") from error

    if not isinstance(payload, dict):
        raise PromptOutputValidationError(f"{schema_name} must be a JSON object")

    validators = {
        "IngestQuestionsOutput": _validate_ingest_questions,
        "IngestLineageOutput": _validate_ingest_lineage,
        "ScopeFinderOutput": _validate_scope_finder,
        "ReportPreviewOutput": _validate_report_preview,
        "ReportAnalysisOutput": _validate_report_analysis,
        "ReportFinalizationOutput": _validate_report_finalization,
    }
    validator = validators.get(schema_name, _validate_base_contract)
    validator(schema_name, payload)
    return payload


def _validate_base_contract(schema_name: str, payload: dict[str, Any]) -> None:
    _require_keys(schema_name, payload, {"version", "status", "source_refs"})
    if payload["version"] != 1:
        raise PromptOutputValidationError(f"{schema_name}.version must be 1")
    if not isinstance(payload["status"], str) or not payload["status"].strip():
        raise PromptOutputValidationError(f"{schema_name}.status must be a non-empty string")
    _validate_source_refs(schema_name, payload["source_refs"])


def _validate_ingest_questions(schema_name: str, payload: dict[str, Any]) -> None:
    _validate_base_contract(schema_name, payload)
    _require_status(schema_name, payload, "questions_ready")
    _require_keys(schema_name, payload, {"file_version_id", "questions"})
    _require_non_empty_string(schema_name, payload, "file_version_id")
    if not isinstance(payload["questions"], list):
        raise PromptOutputValidationError(f"{schema_name}.questions must be a list")
    for index, question in enumerate(payload["questions"]):
        if not isinstance(question, dict):
            raise PromptOutputValidationError(f"{schema_name}.questions[{index}] must be an object")
        question_path = f"{schema_name}.questions[{index}]"
        _require_keys(question_path, question, {"question_text", "kind", "status", "rationale", "source_refs"})
        _require_non_empty_string(question_path, question, "question_text")
        _require_non_empty_string(question_path, question, "rationale")
        _require_status(question_path, question, "open")
        if question["kind"] not in {"free_text", "single_select", "multi_select", "number", "date"}:
            raise PromptOutputValidationError(f"{question_path}.kind is not supported")
        _validate_source_refs(f"{schema_name}.questions[{index}].source_refs", question["source_refs"])
        if "options" in question and not isinstance(question["options"], list):
            raise PromptOutputValidationError(f"{schema_name}.questions[{index}].options must be a list")


def _validate_ingest_lineage(schema_name: str, payload: dict[str, Any]) -> None:
    _validate_base_contract(schema_name, payload)
    _require_status(schema_name, payload, "lineage_ready")
    _require_keys(schema_name, payload, {"file_version_id", "artifact", "lineage"})
    _require_non_empty_string(schema_name, payload, "file_version_id")
    _validate_artifact(f"{schema_name}.artifact", payload["artifact"], expected_kind="ingest_lineage")
    if not isinstance(payload["lineage"], list) or not payload["lineage"]:
        raise PromptOutputValidationError(f"{schema_name}.lineage must be a non-empty list")
    for index, item in enumerate(payload["lineage"]):
        item_path = f"{schema_name}.lineage[{index}]"
        if not isinstance(item, dict):
            raise PromptOutputValidationError(f"{item_path} must be an object")
        _require_keys(item_path, item, {"claim", "source_refs"})
        _require_non_empty_string(item_path, item, "claim")
        _validate_source_refs(f"{item_path}.source_refs", item["source_refs"])
        if "caveats" in item and not isinstance(item["caveats"], list):
            raise PromptOutputValidationError(f"{item_path}.caveats must be a list")


def _validate_scope_finder(schema_name: str, payload: dict[str, Any]) -> None:
    _validate_base_contract(schema_name, payload)
    _require_status(schema_name, payload, "scope_ready")
    _require_keys(schema_name, payload, {"question", "scope"})
    _require_non_empty_string(schema_name, payload, "question")
    if not isinstance(payload["scope"], dict):
        raise PromptOutputValidationError(f"{schema_name}.scope must be an object")
    _require_keys(
        f"{schema_name}.scope",
        payload["scope"],
        {"answer_goal", "selected_sources", "workbook_constraints", "exclusions"},
    )
    _require_non_empty_string(f"{schema_name}.scope", payload["scope"], "answer_goal")
    _validate_source_refs(f"{schema_name}.scope.selected_sources", payload["scope"]["selected_sources"])
    _require_list(f"{schema_name}.scope.workbook_constraints", payload["scope"]["workbook_constraints"])
    _require_list(f"{schema_name}.scope.exclusions", payload["scope"]["exclusions"])


def _validate_report_preview(schema_name: str, payload: dict[str, Any]) -> None:
    _validate_base_contract(schema_name, payload)
    _require_status(schema_name, payload, "preview_ready")
    _require_keys(schema_name, payload, {"markdown", "exchange", "visuals", "artifact"})
    if not isinstance(payload["markdown"], str) or not payload["markdown"].strip():
        raise PromptOutputValidationError(f"{schema_name}.markdown must be a non-empty string")
    if not isinstance(payload["exchange"], dict):
        raise PromptOutputValidationError(f"{schema_name}.exchange must be an object")
    _validate_visuals(schema_name, payload["visuals"])
    _validate_artifact(f"{schema_name}.artifact", payload["artifact"], expected_kind="report_preview")


def _validate_report_analysis(schema_name: str, payload: dict[str, Any]) -> None:
    _validate_base_contract(schema_name, payload)
    _require_status(schema_name, payload, "analysis_ready")
    _require_keys(schema_name, payload, {"findings", "artifact", "visuals"})
    if not isinstance(payload["findings"], list) or not payload["findings"]:
        raise PromptOutputValidationError(f"{schema_name}.findings must be a non-empty list")
    for index, finding in enumerate(payload["findings"]):
        finding_path = f"{schema_name}.findings[{index}]"
        if not isinstance(finding, dict):
            raise PromptOutputValidationError(f"{finding_path} must be an object")
        _require_keys(finding_path, finding, {"headline", "detail", "source_refs"})
        _require_non_empty_string(finding_path, finding, "headline")
        _require_non_empty_string(finding_path, finding, "detail")
        _validate_source_refs(f"{finding_path}.source_refs", finding["source_refs"])
    _validate_artifact(f"{schema_name}.artifact", payload["artifact"], expected_kind="report_analysis")
    _validate_visuals(schema_name, payload["visuals"])


def _validate_report_finalization(schema_name: str, payload: dict[str, Any]) -> None:
    _validate_base_contract(schema_name, payload)
    _require_status(schema_name, payload, "final_ready")
    _require_keys(schema_name, payload, {"markdown", "artifact", "visuals"})
    _require_non_empty_string(schema_name, payload, "markdown")
    _validate_artifact(f"{schema_name}.artifact", payload["artifact"], expected_kind="report_final")
    _validate_visuals(schema_name, payload["visuals"])


def _validate_artifact(schema_name: str, value: Any, *, expected_kind: str) -> None:
    if not isinstance(value, dict):
        raise PromptOutputValidationError(f"{schema_name} must be an object")
    _require_keys(schema_name, value, {"kind", "version", "status", "source_refs"})
    if value["kind"] != expected_kind:
        raise PromptOutputValidationError(f"{schema_name}.kind must be {expected_kind}")
    if value["version"] != 1:
        raise PromptOutputValidationError(f"{schema_name}.version must be 1")
    _require_non_empty_string(schema_name, value, "status")
    _validate_source_refs(f"{schema_name}.source_refs", value["source_refs"])


def _validate_visuals(schema_name: str, value: Any) -> None:
    if not isinstance(value, list):
        raise PromptOutputValidationError(f"{schema_name}.visuals must be a list")
    for index, visual in enumerate(value):
        visual_path = f"{schema_name}.visuals[{index}]"
        if not isinstance(visual, dict):
            raise PromptOutputValidationError(f"{visual_path} must be an object")
        _require_keys(visual_path, visual, {"title", "visual_type", "status", "source_refs"})
        _require_non_empty_string(visual_path, visual, "title")
        _require_non_empty_string(visual_path, visual, "visual_type")
        _require_non_empty_string(visual_path, visual, "status")
        _validate_source_refs(f"{visual_path}.source_refs", visual["source_refs"])


def _require_keys(schema_name: str, payload: dict[str, Any], keys: set[str]) -> None:
    missing = keys.difference(payload)
    if missing:
        raise PromptOutputValidationError(f"{schema_name} missing required keys: {sorted(missing)}")


def _require_status(schema_name: str, payload: dict[str, Any], expected: str) -> None:
    if payload["status"] != expected:
        raise PromptOutputValidationError(f"{schema_name}.status must be {expected}")


def _require_non_empty_string(schema_name: str, payload: dict[str, Any], key: str) -> None:
    if not isinstance(payload[key], str) or not payload[key].strip():
        raise PromptOutputValidationError(f"{schema_name}.{key} must be a non-empty string")


def _require_list(schema_name: str, value: Any) -> None:
    if not isinstance(value, list):
        raise PromptOutputValidationError(f"{schema_name} must be a list")


def _validate_source_refs(schema_name: str, value: Any) -> None:
    if not isinstance(value, list) or len(value) == 0:
        raise PromptOutputValidationError(f"{schema_name} must include at least one source reference")
    for index, ref in enumerate(value):
        if not isinstance(ref, dict) or not ref.get("kind") or not ref.get("id"):
            raise PromptOutputValidationError(f"{schema_name}[{index}] must include kind and id")
