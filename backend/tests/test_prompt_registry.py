from app.ai.prompts.registry import PromptRegistry


def test_scope_finder_prompt_is_top_down_json_prompt() -> None:
    definition = PromptRegistry.default().get("scope_finder", "v1")

    assert "top-down" in definition.template
    assert definition.model_settings == {"response_format": "json"}
    assert definition.variant_id == "scope_finder.v1.default"
    assert definition.input_schema == "ScopeFinderInput"
    assert definition.output_schema == "ScopeFinderOutput"
    assert definition.eval_fixture_ids == []
    assert definition.parser == "json"
