"""Exercise the actual LNbits extension manager in a disposable FakeWallet server."""

import asyncio
import hashlib
import json
import os
from pathlib import Path
import secrets
import socket
import sys
import tempfile
from zipfile import ZipFile

import httpx
import uvicorn

ROOT = Path(__file__).resolve().parents[1]
CORE = Path(os.environ["LNBITS_CORE_PATH"]).resolve()
CONFIG = json.loads((ROOT / "config.json").read_text())
EXT, VERSION = CONFIG["id"], CONFIG["version"]
ZIP = ROOT / "dist" / f"{EXT}-{VERSION}.zip"
REGISTRY = "https://raw.githubusercontent.com/lnbits/lnbits-extensions-wasm/main/extensions-dev.json"
PUBLISHED = os.getenv("TEST_PUBLISHED") == "1"
SOURCE = REGISTRY if PUBLISHED else "https://fixtures.invalid/extensions-dev.json"


ORIGINAL = os.getenv("SUBDOMAINS_SOURCE")
ORIGINAL_MANIFEST = "https://fixtures.invalid/python.json"


def local_artifacts():
    """Only substitute external fixture bytes. The installer checks the digest."""
    from lnbits.core.models import extensions
    from wasmtime import Engine
    from wasmtime.component import Component

    with ZipFile(ZIP) as archive:
        engine = Engine()
        module = Component(engine, archive.read(f"{EXT}/" + CONFIG["wasm"]["module"]))
        exports = module.type.exports(engine)
        for export in CONFIG["wasm"]["exports"]:
            assert export["name"] in exports, export
    archive_url = f"https://fixtures.invalid/{ZIP.name}"
    details_url = "https://fixtures.invalid/config.json"
    release = dict(
        CONFIG,
        archive=archive_url,
        details_link=details_url,
        hash=hashlib.sha256(ZIP.read_bytes()).hexdigest(),
        repo=f"https://github.com/lnbits/{EXT}",
    )

    metadata = {SOURCE: {"extensions": [release]}, details_url: CONFIG}
    archives = {archive_url: ZIP}
    if ORIGINAL:
        import subprocess

        upstream = Path(ORIGINAL)
        rev = "9ac3ac679cf0764b2d0748badd9fc101d62c6c8d"
        original_zip = Path(os.environ["LNBITS_DATA_FOLDER"]) / "subdomains.zip"
        subprocess.run(
            [
                "git",
                "-C",
                str(upstream),
                "archive",
                "--format=zip",
                "--prefix=subdomains/",
                "-o",
                str(original_zip),
                rev,
            ],
            check=True,
        )
        with ZipFile(original_zip) as archive:
            original = json.loads(archive.read("subdomains/config.json"))
        remote = "https://fixtures.invalid/subdomains.zip"
        archives[remote] = original_zip
        metadata[ORIGINAL_MANIFEST] = {
            "extensions": [
                dict(
                    original,
                    id="subdomains",
                    repo="https://github.com/lnbits/subdomains",
                    archive=remote,
                    hash=hashlib.sha256(original_zip.read_bytes()).hexdigest(),
                )
            ]
        }

    async def fetch(url, error_msg):
        return metadata[url]

    async def download(url, save_path):
        save_path.write_bytes(archives[url].read_bytes())

    extensions.extension_metadata_get = fetch
    extensions.download_url_async = download


def provider_fixture():
    from contextlib import asynccontextmanager
    from lnbits.core.wasm_ext.client import http

    records = {"occupied.shop.example": [{"name": "occupied.shop.example"}]}
    created, delivered = [], []

    @asynccontextmanager
    async def stream(self, method, url, *, headers, content):
        req = httpx.Request(method, url, headers=headers, content=content)
        if req.url.host == "hooks.example.org":
            assert "authorization" not in req.headers
            assert req.method == "POST"
            body = json.loads(content)
            assert (
                body["cf_response"]["result"]["name"]
                == body["subdomain"] + "." + body["domain"]
            )
            assert req.headers["idempotency-key"] not in delivered
            delivered.append(req.headers["idempotency-key"])
            status = 503 if body["subdomain"] == "late" else 200
            yield httpx.Response(status, json={}, request=req)
            return
        assert req.url.host == "api.cloudflare.com"
        zone_id = req.url.path.split("/")[4]
        assert req.headers["authorization"] == "Bearer " + credential
        domain = {"a" * 32: "shop.example", "b" * 32: "other.example"}.get(zone_id)
        if not domain:
            yield httpx.Response(403, json={"success": False}, request=req)
            return
        if req.url.path.endswith("/dns_records"):
            if method == "GET":
                name = req.url.params["name.exact"]
                assert name.endswith("." + domain)
                rows = records.get(name, [])
                if name == "late.shop.example" and name not in records:
                    # An unrelated record appears after the initial availability check.
                    records[name] = [
                        {"name": name, "comment": "belongs to another service"}
                    ]
                result = dict(
                    success=True, result=rows, result_info={"total_count": len(rows)}
                )
            else:
                assert method == "POST"
                data = json.loads(content)
                name = data["name"]
                assert name not in records
                created.append(name)
                assert data["ttl"] == 1 and not data["proxied"]
                data["id"] = secrets.token_hex(16)
                records[name] = [data]
                if name == "timeout.shop.example":
                    raise httpx.ReadTimeout("Lost response", request=req)
                result = dict(success=True, result=data)
        else:
            assert method == "GET"
            result = dict(
                success=True, result=dict(id=zone_id, name=domain, status="active")
            )
        yield httpx.Response(200, json=result, request=req)

    class FixtureClient(http.SafeHttpClient):
        pass

    credential = secrets.token_urlsafe(24)
    FixtureClient.stream = stream
    http.SafeHttpClient = FixtureClient
    return credential, created, delivered, records


async def replay_and_recover(api, created, delivered, records):
    from lnbits.core.crud.payments import get_standalone_payment
    from lnbits.core.crud.scheduler import get_scheduled_jobs_paginated
    from lnbits.core.wasm_ext.wasm.events import dispatch_wasm_invoice_paid
    from lnbits.core.wasm_ext.wasm.scheduler import dispatch_wasm_schedule

    owner = (await api.get("/api/v1/auth")).raise_for_status().json()
    jobs = await get_scheduled_jobs_paginated("extension:dnsshop", owner["id"])
    assert len(jobs.data) == 1 and jobs.data[0].handler == "recover"
    endpoint = "/api/v1/ext/dnsshop/"

    async def orders():
        rows = (await api.get(endpoint + "subdomains")).raise_for_status().json()
        return {r["subdomain"]: r for r in rows}

    async with asyncio.timeout(30):
        while "timeout.shop.example" not in created:
            await asyncio.sleep(0.2)
    await dispatch_wasm_schedule(jobs.data[0])
    rows = await orders()
    assert rows["timeout"]["state"] == "complete", rows["timeout"]["state"]
    assert rows["timeout"]["delivery"] == "delivered"
    late = rows["late"]
    assert late["state"] == "conflict" and late["paid"]
    assert "late.shop.example" not in created
    assert late["order_id"] not in delivered
    assert records["late.shop.example"][0]["comment"] == "belongs to another service"
    # An operator fixed the conflict using the order marker. Reconcile only by readback.
    records["late.shop.example"] = [
        dict(
            name="late.shop.example",
            type="A",
            content=late["ip"],
            id=secrets.token_hex(16),
            comment="dnsshop:" + late["order_id"],
            proxied=False,
        )
    ]
    response = await api.post(
        endpoint + "subdomains/" + late["id"] + "/reconcile", json={}
    )
    fixed = response.raise_for_status().json()
    assert fixed["delivery"] == "failed" and fixed["state"] == "complete"
    for row in rows.values():
        payment = await get_standalone_payment(row["id"], incoming=True)
        assert payment and payment.success
        await dispatch_wasm_invoice_paid(payment)
        await dispatch_wasm_invoice_paid(payment)
    await dispatch_wasm_schedule(jobs.data[0])
    assert len(created) == len(set(created)) == len(rows) - 1
    assert len(delivered) == len(rows)
    assert all(row["state"] == "complete" for row in (await orders()).values())
    domain = (await api.get(endpoint + "domains")).raise_for_status().json()[0]
    assert domain["amountmade"] == sum(row["sats"] for row in rows.values())
    for row in rows.values():
        (await api.delete(endpoint + "subdomains/" + row["id"])).raise_for_status()
    (await api.delete(endpoint + "domains/" + domain["id"])).raise_for_status()
    assert not await orders()
    assert len(records) == len(created) + 2
    print(
        "Verified scheduled timeout recovery, duplicate settlement, notification and owner deletion"
    )


async def run_tests(base):
    manager = "/api/v1/extension"
    endpoint = f"{manager}/{EXT}"
    async with httpx.AsyncClient(base_url=base, timeout=90, trust_env=False) as api:
        password = secrets.token_hex(18)
        login = await api.put(
            "/api/v1/auth/first_install",
            json={
                "username": "extension_admin",
                "password": password,
                "password_repeat": password,
                "first_install_token": "",
            },
        )
        token = login.raise_for_status().json()["access_token"]
        api.headers["Authorization"] = f"Bearer {token}"
        releases = (await api.get(endpoint + "/releases")).raise_for_status().json()
        matches = [
            r
            for r in releases
            if r["version"] == VERSION and r["source_repo"] == SOURCE
        ]
        assert len(matches) == 1, releases
        release = matches[0]
        assert release["hash"] == hashlib.sha256(ZIP.read_bytes()).hexdigest()
        assert {p["id"] for p in release["permissions"]} == {
            p["id"] for p in CONFIG["permissions"]
        }
        http = next(p for p in release["permissions"] if p["id"] == "http.request")
        assert http["policies"] == [{"host": "https://api.cloudflare.com"}]
        http["policies"].append({"host": "https://hooks.example.org"})
        response = await api.post(
            manager,
            json={
                "ext_id": EXT,
                "archive": release["archive"],
                "source_repo": SOURCE,
                "version": VERSION,
                "permissions": release["permissions"],
            },
        )
        if response.is_error:
            raise RuntimeError(
                f"Install failed ({response.status_code}) {response.text[:400]}"
            )
        for action in ("deactivate", "activate", "enable"):
            result = await api.put(f"{endpoint}/{action}")
            assert result.raise_for_status().json()["success"], action
        print("Verified installation, permissions and reactivation", EXT, flush=True)
        if ORIGINAL:
            original = (
                (await api.get(manager + "/subdomains/releases"))
                .raise_for_status()
                .json()[0]
            )
            (
                await api.post(
                    manager,
                    json=dict(
                        ext_id="subdomains",
                        source_repo=ORIGINAL_MANIFEST,
                        version=original["version"],
                        archive=original["archive"],
                    ),
                )
            ).raise_for_status()
            (await api.put(manager + "/subdomains/enable")).raise_for_status()
            # Exercise the original purchase endpoint without contacting Cloudflare.
            from unittest.mock import AsyncMock

            source_api = sys.modules["subdomains.views_api"]
            source_tasks = sys.modules["subdomains.tasks"]
            response = {"success": True, "result": {"id": "test-record"}}
            source_api.cloudflare_create_subdomain = AsyncMock(return_value=response)
            source_api.cloudflare_deletesubdomain = AsyncMock()
            source_tasks.cloudflare_create_subdomain = AsyncMock(return_value=response)
        credential, created, delivered, records = provider_fixture()
        process = await asyncio.create_subprocess_exec(
            "node",
            "dev/test.mjs",
            cwd=ROOT,
            env=dict(
                os.environ,
                LNBITS_CORE_PATH=str(CORE),
                BASE_URL=base,
                ADMIN_TOKEN=token,
                DNS_FIXTURE_TOKEN=credential,
            ),
        )
        if await process.wait():
            raise RuntimeError("Integration or Playwright test failed")
        await replay_and_recover(api, created, delivered, records)


async def test_server(data):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", int(os.getenv("DNS_TEST_PORT", "18101"))))
        port = sock.getsockname()[1]
        base = f"http://127.0.0.1:{port}"
        os.environ.update(
            HOST="127.0.0.1",
            PORT=str(port),
            LNBITS_BASEURL=base,
            LNBITS_BACKEND_WALLET_CLASS="FakeWallet",
            LNBITS_ADMIN_UI="true",
            LNBITS_ALLOW_NEW_ACCOUNTS="true",
            LNBITS_DATA_FOLDER=data,
            LNBITS_DATABASE_URL="",
            LNBITS_EXTENSIONS_PATH=data,
            LNBITS_WASM_EXTENSIONS_PATH=f"{data}/wasm_extensions",
            LNBITS_EXTENSIONS_MANIFESTS=json.dumps(
                [ORIGINAL_MANIFEST] if ORIGINAL else []
            ),
            LNBITS_EXTENSIONS_DEFAULT_INSTALL="[]",
            LNBITS_WASM_EXTENSIONS_MANIFESTS=json.dumps([SOURCE]),
            AUTH_HTTPS_ONLY="false",
            DEBUG="false",
            LNBITS_ENABLE_LOG_TO_FILE="false",
        )
        os.chdir(CORE)
        sys.path.insert(0, str(CORE))
        from lnbits.app import create_app
        from lnbits.settings import settings

        assert Path(settings.lnbits_path).resolve() == CORE / "lnbits"
        assert settings.lnbits_backend_wallet_class == "FakeWallet"
        if not PUBLISHED:
            local_artifacts()
        server = uvicorn.Server(uvicorn.Config(create_app(), log_level="warning"))
        serving = asyncio.create_task(server.serve(sockets=[sock]))
        try:
            async with asyncio.timeout(90):
                while not server.started:
                    if serving.done():
                        raise RuntimeError("Core failed to start")
                    await asyncio.sleep(0.05)
            await run_tests(base)
        finally:
            server.should_exit = True
            await asyncio.wait_for(serving, 15)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as data:
        asyncio.run(test_server(data))
