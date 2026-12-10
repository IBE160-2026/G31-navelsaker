"""Skriver ``testdata/mrp-run-changes-examples.json`` på nytt fra fasiten (story 5.2).

Kjøres fra ``backend`` når ``compare_runs`` eller fasiten endres::

    uv run python -m tests.mrp.write_change_examples

Testen ``FR-17-eksempler`` i ``test_compare.py`` feiler til fila er skrevet på nytt. Se over
diffen før commit: endrede eksempler betyr endret oppførsel i frontendtestene.
"""

import json
from pathlib import Path

from tests.mrp.support import change_examples

TESTDATA = Path(__file__).resolve().parents[3] / "testdata"


def main() -> None:
    fixture = TESTDATA / "testfartoy-v1"
    expected = json.loads((fixture / "expected.json").read_text(encoding="utf-8"))["scenarios"]
    document = change_examples(expected, fixture / "input.json")
    target = TESTDATA / "mrp-run-changes-examples.json"
    text = json.dumps(document, ensure_ascii=False, indent=2) + "\n"
    target.write_text(text, encoding="utf-8", newline="\n")
    print(f"Skrev {target.name} med overgangene {', '.join(document['examples'])}.")


if __name__ == "__main__":
    main()
