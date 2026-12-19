#!/usr/bin/env python3
"""Build a Docker image and verify the actual service over the published loopback port."""
from datetime import datetime, timezone
from http.client import HTTPConnection
from pathlib import Path
import argparse
import hashlib
import json
import os
import secrets
import shlex
import shutil
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
IMAGE = "voicetutor-glossary:1.0"


def check(ok, reason):
    if not ok:
        raise RuntimeError(reason)


def verify_http(port, log):
    def request(path, method="GET", expected=200, verbose=True):
        conn = HTTPConnection("127.0.0.1", port, timeout=8)
        try:
            conn.request(method, path)
            res = conn.getresponse()
            data = res.read()
            if verbose:
                log(f"{method} {path} -> {res.status} bytes={len(data)}")
            check(res.status == expected, f"{method} {path}: HTTP {res.status} (expected {expected})")
            if method == "HEAD":
                check(not data, "Unexpected body in HEAD")
            if expected == 200 and path.endswith(".json"):
                check(res.getheader("Content-Type", "").startswith("application/json"), path)
            if method == "GET" and expected == 200:
                local = ROOT / "dist" / (path.lstrip("/") or "index.html")
                check(data == local.read_bytes(), "Response differs from dist: " + path)
            return data
        finally:
            conn.close()

    for path in ("/", "/app.js", "/style.css", "/method.html", "/mindmap.svg"):
        request(path)
    health = json.loads(request("/api/v1/health.json"))
    log("health=" + json.dumps(health, separators=(",", ":")))
    check(health["status"] == "ok", "health status")
    terms = json.loads(request("/api/v1/terms.json"))
    groups = json.loads(request("/api/v1/groups.json"))
    graph = json.loads(request("/api/v1/graph.json"))
    sources = json.loads(request("/api/v1/sources.json"))
    check(len(terms) == health["terms"] == len(graph["nodes"]) > 0, "Inconsistent count")
    ids = {term["id"] for term in terms}
    check(ids == {node["id"] for node in graph["nodes"]}, "Graph node mismatch")
    for term in terms:
        path = "/api/v1/terms/" + term["id"] + ".json"
        card = json.loads(request(path, verbose=(term["id"] == "wer")))
        check(card == term, "Card mismatch: " + path)
    members = []
    for group in groups:
        path = "/api/v1/groups/" + group["id"] + ".json"
        subset = json.loads(request(path, verbose=False))
        check(subset and all(x["group"] == group["id"] for x in subset), path)
        members.extend(x["id"] for x in subset)
    check(sorted(members) == sorted(ids), "Group membership mismatch")
    log(f"cards={len(terms)} groups={len(groups)} edges={len(graph['edges'])} sources={len(sources)}")
    request("/api/v1/terms/wer.json", "HEAD")
    request("/api/v1/terms/unknown-id.json", expected=404)
    request("/api/v1/terms.json", "POST", 405)


def run(args, log):
    def command(*parts, echo=True):
        parts = [str(x) for x in parts]
        log("$ " + shlex.join(parts))
        p = subprocess.run(parts, cwd=ROOT, stdout=subprocess.PIPE,
                           stderr=subprocess.STDOUT, text=True, errors="replace")
        output = p.stdout.rstrip()
        if output and (echo or p.returncode):
            log(output)
        check(p.returncode == 0, "Exit code " + str(p.returncode))
        return output

    log("UTC " + datetime.now(timezone.utc).isoformat(timespec="seconds"))
    if os.environ.get("GITHUB_SHA"):
        log("revision=" + os.environ["GITHUB_SHA"])
        log("run=https://github.com/" + os.environ["GITHUB_REPOSITORY"] +
            "/actions/runs/" + os.environ["GITHUB_RUN_ID"])
    check(shutil.which("docker"), "Docker CLI not found")
    command("docker", "version", "--format", "Docker client={{.Client.Version}} server={{.Server.Version}}")
    if args.load:
        command("docker", "load", "-i", args.load.resolve())
    else:
        command("docker", "build", "-t", IMAGE, ".")
    image = command("docker", "image", "inspect", IMAGE, "--format",
                    "{{.Id}} {{.Os}}/{{.Architecture}}")
    image_id, platform = image.splitlines()[-1].split()
    if args.arch:
        check(platform == "linux/" + args.arch, platform)
    name = "vt-" + secrets.token_hex(4)
    output = command("docker", "run", "-d", "--name", name,
                     "-p", "127.0.0.1::8080", "--read-only", "--cap-drop=ALL",
                     "--health-interval=2s", IMAGE)
    cid = output.splitlines()[-1]
    check(len(cid) == 64 and all(ch in "0123456789abcdef" for ch in cid), "Container ID")
    try:
        binding = command("docker", "port", cid[:12], "8080/tcp")
        port = int(binding.splitlines()[-1].rsplit(":", 1)[1])
        for _ in range(25):
            proc = subprocess.run(["docker", "inspect", "--format", "{{.State.Health.Status}}", cid],
                                  check=True, stdout=subprocess.PIPE, text=True)
            if proc.stdout.strip() == "healthy":
                break
            time.sleep(1)
        state = command("docker", "inspect", "--format",
                        "{{.State.Status}} {{.State.Health.Status}} {{.Image}}", cid[:12])
        check(state == "running healthy " + image_id, "Container or health status mismatch")
        result = command("docker", "exec", cid[:12], "/glossary", "healthcheck")
        check(result == "ok", "Application health check")
        verify_http(port, log)
    finally:
        command("docker", "rm", "-f", cid[:12])
    if args.save:
        args.save.parent.mkdir(parents=True, exist_ok=True)
        command("docker", "save", "-o", args.save.resolve(), IMAGE)
        log("sha256=" + hashlib.sha256(args.save.read_bytes()).hexdigest() + "  " + args.save.name)
    log("PASS " + platform + " " + ("load" if args.load else "build") + " + run + HTTP")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--arch", choices=("amd64", "arm64"))
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--save", type=Path, help="Export the successfully tested image")
    mode.add_argument("--load", type=Path, help="Test a supplied .tar instead of building")
    parser.add_argument("--log", type=Path, default=Path("docker-check.txt"))
    args = parser.parse_args()
    args.log.parent.mkdir(parents=True, exist_ok=True)
    with args.log.open("w", encoding="utf-8") as stream:
        def log(line):
            print(line, flush=True)
            print(line, file=stream, flush=True)
        try:
            run(args, log)
        except Exception as exc:
            log("FAIL " + str(exc))
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
