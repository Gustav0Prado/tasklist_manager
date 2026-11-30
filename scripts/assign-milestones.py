
import argparse
import csv
import subprocess
import sys
from pathlib import Path

CSV_PATH = Path("scripts/issues.csv")


def run(command):
    return subprocess.run(
        command,
        capture_output=True,
        text=True,
        check=True
    ).stdout


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Aplica as alterações. Sem isso, apenas simula."
    )
    args = parser.parse_args()

    if not CSV_PATH.exists():
        sys.exit(f"CSV não encontrado: {CSV_PATH}")

    # Busca todas as issues do repositório atual.
    issues = run([
        "gh", "issue", "list",
        "--state", "all",
        "--limit", "1000",
        "--json", "number,title"
    ])

    import json
    issues = json.loads(issues)

    issue_map = {issue["title"]: issue["number"] for issue in issues}

    with CSV_PATH.open(encoding="utf-8-sig", newline="") as file:
        rows = csv.DictReader(file)

        for row in rows:
            title = row["title"].strip()
            milestone = row["milestone"].strip()

            if not milestone:
                continue

            number = issue_map.get(title)

            if number is None:
                print(f"[NÃO ENCONTRADA] {title}")
                continue

            command = [
                "gh", "issue", "edit", str(number),
                "--milestone", milestone
            ]

            if args.apply:
                try:
                    run(command)
                    print(f"[OK] #{number} → {milestone}")
                except subprocess.CalledProcessError as error:
                    print(f"[ERRO] #{number}: {error.stderr.strip()}")
            else:
                print(f"[SIMULAÇÃO] #{number} → {milestone}")


if __name__ == "__main__":
    main()
