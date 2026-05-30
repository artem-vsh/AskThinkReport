from app.ai.prompts.registry import PromptRegistry


def test_scope_finder_prompt_is_top_down_json_prompt() -> None:
    definition = PromptRegistry.default().get("scope_finder", "v1")

    assert "top-down" in definition.template
    assert definition.model_settings == {"response_format": "json"}
    assert definition.variant_id == "scope_finder.v1.default"
    assert definition.input_schema == "ScopeFinderInput"
    assert definition.output_schema == "ScopeFinderOutput"
    assert definition.eval_fixture_ids == []
    assert definition.parser == "contract_json"


def test_prompt_registry_reads_normal_yaml_lists(tmp_path) -> None:
    prompt_dir = tmp_path / "scope_finder"
    prompt_dir.mkdir()
    (prompt_dir / "v1.md").write_text("Work top-down. Return JSON.", encoding="utf-8")
    (prompt_dir / "prompt.yaml").write_text(
        """
key: scope_finder
version: v1
response_format: json
variant_id: scope_finder.v1.test
input_schema: ScopeFinderInput
output_schema: ScopeFinderOutput
eval_fixture_ids:
  - fixture_a
  - fixture_b
parser: json
""".strip(),
        encoding="utf-8",
    )

    definition = PromptRegistry(tmp_path).get("scope_finder", "v1")

    assert definition.eval_fixture_ids == ["fixture_a", "fixture_b"]
