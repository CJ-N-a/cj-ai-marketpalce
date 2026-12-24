#!/usr/bin/env python3
"""PreToolUse guard of the architecture-review plugin. See guard_lib.py."""
import os
import sys

sys.dont_write_bytecode = True  # the plugin directory must stay unchanged
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guard_lib import base_read, check_command, main  # noqa: E402

main({"architecture-review:architecture-reviewer": {"bash": [base_read, check_command]}})
