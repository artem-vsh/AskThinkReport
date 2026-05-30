import json

import pytest

from app.ai.parsers import PromptOutputValidationError, parse_prompt_output
from app.ai.prompts.registry import PromptRegistry


PRODUCT_PROMPTS = [
    "ingest_questions",
    "ingest_lineage",
    "scope_finder",
    "report_preview",
    "report_analysis",
    "report_finalization",
]


def test_product_prompts_have_contract_metadata_and_real_instructions() -> None:
    registry = PromptRegistry.default()

    for key in PRODUCT_PROMPTS:
        definition = registry.get(key, "v1")

        assert definition.variant_id == f"{key}.v1.default"
        assert definition.model_settings == {"response_format": "json"}
        assert definition.input_schema
        assert definition.output_schema
        assert definition.parser == "contract_json"
        assert "top-down" in definition.template
        assert "fact-based" in definition.template
        assert "Return only valid JSON" in definition.template
        assert "source_refs" in definition.template
        assert "lineage" in definition.template
        assert "status" in definition.template
        assert "version" in definition.template


def test_ingest_questions_parser_rejects_missing_question_source_refs() -> None:
    with pytest.raises(PromptOutputValidationError, match="IngestQuestionsOutput"):
        parse_prompt_output(
            "IngestQuestionsOutput",
            json.dumps(
                {
                    "version": 1,
                    "status": "questions_ready",
                    "file_version_id": "filever_1",
                    "source_refs": [{"kind": "file_version", "id": "filever_1"}],
                    "questions": [
                        {
                            "question_text": "Which tab is authoritative?",
                            "kind": "free_text",
                            "status": "open",
                        }
                    ],
                }
            ),
        )


def test_scope_parser_rejects_non_json_output() -> None:
    with pytest.raises(PromptOutputValidationError, match="valid JSON"):
        parse_prompt_output("ScopeFinderOutput", "Use the May workbook.")


def test_report_preview_parser_rejects_missing_artifact_metadata() -> None:
    with pytest.raises(PromptOutputValidationError, match="ReportPreviewOutput"):
        parse_prompt_output(
            "ReportPreviewOutput",
            json.dumps(
                {
                    "version": 1,
                    "status": "preview_ready",
                    "markdown": "# Preview\nRevenue increased.",
                    "source_refs": [{"kind": "file_version", "id": "filever_1"}],
                    "exchange": {"summary": "drafted preview"},
                    "visuals": [],
                }
            ),
        )
