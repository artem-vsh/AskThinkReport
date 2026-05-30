from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class PromptDefinition:
    key: str
    version: str
    template: str
    model_settings: dict[str, Any]
    variant_id: str
    input_schema: str
    output_schema: str
    eval_fixture_ids: list[str]
    parser: str


class PromptRegistry:
    def __init__(self, root: Path) -> None:
        self.root = root

    @classmethod
    def default(cls) -> "PromptRegistry":
        return cls(Path(__file__).resolve().parent)

    def get(self, key: str, version: str) -> PromptDefinition:
        prompt_dir = self.root / key
        template_path = prompt_dir / f"{version}.md"
        metadata_path = prompt_dir / "prompt.yaml"
        template = template_path.read_text(encoding="utf-8")
        metadata = self._read_metadata(metadata_path)

        if metadata["key"] != key or metadata["version"] != version:
            raise ValueError(f"Prompt metadata mismatch for {key}/{version}")

        return PromptDefinition(
            key=metadata["key"],
            version=metadata["version"],
            template=template,
            model_settings={"response_format": metadata["response_format"]},
            variant_id=metadata["variant_id"],
            input_schema=metadata["input_schema"],
            output_schema=metadata["output_schema"],
            eval_fixture_ids=metadata["eval_fixture_ids"],
            parser=metadata["parser"],
        )

    def _read_metadata(self, path: Path) -> dict[str, Any]:
        raw: dict[str, Any] = {}
        for line in path.read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.strip().startswith("#"):
                continue
            key, value = line.split(":", 1)
            value = value.strip()
            raw[key.strip()] = [] if value == "[]" else value

        required = {
            "key",
            "version",
            "response_format",
            "variant_id",
            "input_schema",
            "output_schema",
            "eval_fixture_ids",
            "parser",
        }
        missing = required.difference(raw)
        if missing:
            raise ValueError(f"Prompt metadata missing keys: {sorted(missing)}")
        if not isinstance(raw["eval_fixture_ids"], list):
            raise ValueError("eval_fixture_ids must be a list")
        return raw
