import json
import sys


sys.stdin.read()
print(
    json.dumps(
        {
            "hookSpecificOutput": {
                "hookEventName": "UserPromptSubmit",
                "additionalContext": (
                    "For this repository, apply the ponytail:ponytail skill to every task; "
                    "for coding or implementation, load/follow that skill before editing. "
                    "If the task needs source-code discovery or reasoning and .codegraph/ "
                    "exists, call CodeGraph codegraph_explore before rg/grep/find or reading "
                    "source (CLI fallback: codegraph explore '<task>'). Skip CodeGraph when "
                    "no source investigation is needed, such as render-only or asset-only work."
                ),
            }
        }
    )
)
