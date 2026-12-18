"""Keep experimental ayanamsas out of the application process."""
import subprocess
import sys
from pathlib import Path


def test_manuscript_sensitivity():
    script = Path(__file__).resolve().parents[1] / "scripts/manuscript_sensitivity.py"
    subprocess.run([sys.executable, str(script)], check=True, timeout=60)
    subprocess.run([sys.executable, str(script.with_name("archive_dates.py"))], check=True, timeout=60)
