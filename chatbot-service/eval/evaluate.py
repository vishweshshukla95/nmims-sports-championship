"""Measures answer accuracy and latency of a running chatbot service.

Usage (from chatbot-service/):
    python eval/evaluate.py --url http://localhost:8000 --key <CHATBOT_SERVICE_KEY>

A question passes if the answer contains every expected phrase (case-insensitive),
or, for off-topic questions, if the bot correctly refuses. Add questions to
eval/questions.json as you find ones the bot gets wrong.
"""

import argparse
import json
import statistics
import time
from pathlib import Path

import httpx


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://localhost:8000")
    parser.add_argument("--key", required=True)
    args = parser.parse_args()

    cases = json.loads((Path(__file__).parent / "questions.json").read_text())
    passed, latencies = 0, []

    with httpx.Client(timeout=60) as client:
        for case in cases:
            start = time.perf_counter()
            res = client.post(
                f"{args.url}/ask",
                headers={"x-chatbot-key": args.key},
                json={"question": case["q"]},
            )
            latencies.append(time.perf_counter() - start)
            res.raise_for_status()
            data = res.json()

            if case.get("expect_refusal"):
                ok = not data["grounded"]
            else:
                answer = data["answer"].lower()
                ok = data["grounded"] and all(e.lower() in answer for e in case["expect"])

            passed += ok
            print(f"{'PASS' if ok else 'FAIL'}  {case['q']}")
            if not ok:
                print(f"      -> {data['answer'][:160]}")

    total = len(cases)
    print(f"\nAccuracy: {passed}/{total} = {passed / total:.0%}")
    print(f"Latency:  median {statistics.median(latencies):.2f}s, max {max(latencies):.2f}s")


if __name__ == "__main__":
    main()
