"""Make an offline OCI archive with Docker load metadata from a static Linux executable."""
import argparse
import hashlib
import io
import json
import struct
import tarfile
from pathlib import Path

IMAGE = "voicetutor-glossary:1.0"


def encoded(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def add(tar, name, payload, mode=0o644):
    header = tarfile.TarInfo(name)
    header.size, header.mode, header.mtime = len(payload), mode, 0
    tar.addfile(header, io.BytesIO(payload))


def build(binary, arch, dest):
    program = binary.read_bytes()
    expected = {"amd64": 62, "arm64": 183}[arch]
    if program[:6] != b"\x7fELF\x02\x01" or struct.unpack_from("<H", program, 18)[0] != expected:
        raise ValueError(f"Executable is not Linux ELF for {arch}")
    layerfile = io.BytesIO()
    with tarfile.open(fileobj=layerfile, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        add(tar, "glossary", program, 0o755)
    layer = layerfile.getvalue()
    blobs = {}
    def blob(kind, data):
        sha = digest(data)
        blobs["blobs/sha256/" + sha] = data
        return {"mediaType": kind, "size": len(data), "digest": "sha256:" + sha}
    layer_ref = blob("application/vnd.oci.image.layer.v1.tar", layer)
    config = {"architecture": arch, "os": "linux", "config": {
        "Entrypoint": ["/glossary"], "Env": ["PORT=8080"], "WorkingDir": "/",
        "User": "65532:65532", "ExposedPorts": {"8080/tcp": {}},
        "Healthcheck": {"Test": ["CMD", "/glossary", "healthcheck"], "Interval": 30000000000, "Timeout": 5000000000}},
        "rootfs": {"type": "layers", "diff_ids": [layer_ref["digest"]]},
        "history": [{"created_by": "Package verified standalone VoiceTutor glossary"}]}
    config_ref = blob("application/vnd.oci.image.config.v1+json", encoded(config))
    manifest = {"schemaVersion": 2, "mediaType": "application/vnd.oci.image.manifest.v1+json", "config": config_ref, "layers": [layer_ref]}
    entry = blob(manifest["mediaType"], encoded(manifest))
    entry.update(platform={"os": "linux", "architecture": arch}, annotations={
        "org.opencontainers.image.ref.name": IMAGE,
        "io.containerd.image.name": "docker.io/library/" + IMAGE})
    files = {"oci-layout": encoded({"imageLayoutVersion": "1.0.0"}),
             "index.json": encoded({"schemaVersion": 2, "mediaType": "application/vnd.oci.image.index.v1+json", "manifests": [entry]}),
             "manifest.json": encoded([{"Config": "blobs/sha256/" + digest(encoded(config)), "RepoTags": [IMAGE], "Layers": ["blobs/sha256/" + digest(layer)]}]),
             **blobs}
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(dest, "w", format=tarfile.USTAR_FORMAT) as archive:
        for name, payload in sorted(files.items()):
            add(archive, name, payload)
    print(f"{arch}: {entry['digest']}  {dest.name}")


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("binary", type=Path)
    args.add_argument("arch", choices=["arm64", "amd64"])
    args.add_argument("dest", type=Path)
    opts = args.parse_args()
    build(opts.binary, opts.arch, opts.dest)

