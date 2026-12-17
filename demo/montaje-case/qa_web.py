"""Visual & runtime QA for docs/index.html, the portfolio: opening, TARS (simulated HUD and video), CASE (hero dive,
worked example, agents, rules, setup guide), projects and contact, desktop 1440x900 (ES) and mobile 390x844 (EN).
Also checks that the saved CASE landing in docs/case/ loads. Screenshots go to docs/_qa_*.png."""
import base64
import json
import shutil
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

import capturar

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"


def eval_js(ws, expr: str):
    res = ws.call("Runtime.evaluate", {"expression": expr, "returnByValue": True})
    if "exceptionDetails" in res:
        raise RuntimeError(f"JS exception: {res['exceptionDetails']}")
    return res.get("result", {}).get("value")


def snap(ws, name: str):
    data = ws.call("Page.captureScreenshot", {"format": "png"})["data"]
    (DOCS / name).write_bytes(base64.b64decode(data))


def scroll_track(ws, selector: str, pct: float, wait: float = 1.0):
    """Scroll so that the sticky track `selector` is at `pct` of its scroll range."""
    eval_js(
        ws,
        f"""(() => {{
            const el = document.querySelector({json.dumps(selector)});
            const top = el.getBoundingClientRect().top + window.scrollY;
            const h = el.offsetHeight - window.innerHeight;
            window.scrollTo(0, top + h * {pct});
            return true;
        }})()""",
    )
    time.sleep(wait)


def capture_page(ws, prefix: str, wait: float):
    snap(ws, f"_qa_{prefix}_0_portfolio.png")

    # TARS: header, then the simulated HUD plays the first example on its own once in view;
    # then the CASE example, chosen by click, and the launch video.
    eval_js(ws, "document.querySelector('#tars').scrollIntoView({behavior:'instant'}); true;")
    time.sleep(0.8)
    snap(ws, f"_qa_{prefix}_0_tars_intro.png")
    eval_js(ws, "document.querySelector('#tars [data-scenario]').scrollIntoView({block:'center', behavior:'instant'}); true;")
    time.sleep(4)
    snap(ws, f"_qa_{prefix}_0_tars_hud_mid.png")
    wait_for(ws, "document.querySelector('#tars [data-scenario]').dataset.done === 'true'", 40)
    time.sleep(0.6)
    snap(ws, f"_qa_{prefix}_0_tars_hud_agenda.png")
    eval_js(ws, "Array.from(document.querySelectorAll('#tars [data-scenario] button')).at(-1).click(); true;")
    time.sleep(6)
    snap(ws, f"_qa_{prefix}_0_tars_hud_case_mid.png")
    wait_for(ws, "document.querySelector('#tars [data-scenario]').dataset.scenario === 'case' && document.querySelector('#tars [data-scenario]').dataset.done === 'true'", 40)
    time.sleep(0.6)
    snap(ws, f"_qa_{prefix}_0_tars_hud_case.png")
    eval_js(ws, "document.querySelector('#tars video').scrollIntoView({block:'center', behavior:'instant'}); true;")
    time.sleep(0.8)
    snap(ws, f"_qa_{prefix}_0_tars_video.png")

    eval_js(ws, "document.querySelector('#case').scrollIntoView({behavior:'instant'}); true;")
    time.sleep(wait)
    snap(ws, f"_qa_{prefix}_1_hero.png")

    # Dive into the core: the rings must stay sharp and uncut while zooming.
    for pct in (0.18, 0.32, 0.45, 0.56, 0.78):
        scroll_track(ws, 'section[aria-label="CASE"]', pct, wait)
        snap(ws, f"_qa_{prefix}_1_dive_{int(pct * 100):02d}.png")

    # Worked example: chat filling up.
    for pct in (0.05, 0.5, 0.97):
        scroll_track(ws, "#demo > div.relative", pct, wait)
        snap(ws, f"_qa_{prefix}_2_demo_{int(pct * 100):02d}.png")

    # Agents: the circle orbiting; a click brings a core to the middle with its card;
    # another click switches agent; Escape closes it.
    eval_js(ws, "document.querySelector('#agents').scrollIntoView({behavior:'instant'}); true;")
    time.sleep(1.5)
    snap(ws, f"_qa_{prefix}_3_agents_idle.png")
    for k in (6, 7):
        eval_js(ws, f"document.querySelectorAll('#agents [role=group] button')[{k}].click(); true;")
        agent_id = eval_js(ws, f"document.querySelectorAll('#agents [role=group] button')[{k}].getAttribute('aria-label')")
        wait_for(ws, f"document.querySelectorAll('#agents [role=group] button')[{k}].getAttribute('aria-pressed') === 'true'", 5)
        time.sleep(1.6)
        snap(ws, f"_qa_{prefix}_3_agents_open_{k}.png")
        print(f"agents open {k}: {agent_id}")
    eval_js(ws, "window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'})); true;")
    wait_for(ws, "document.querySelector('#agents').dataset.open === ''", 5)
    time.sleep(1.4)
    snap(ws, f"_qa_{prefix}_3_agents_closed.png")

    # Rules as diagrams: one capture per screen, with time for the loops to run.
    eval_js(ws, "document.querySelector('#rules').scrollIntoView({behavior:'instant'}); true;")
    for k in range(4):
        time.sleep(1.6)
        snap(ws, f"_qa_{prefix}_4_rules_{k}.png")
        eval_js(ws, "window.scrollBy(0, Math.round(window.innerHeight * 0.8)); true;")

    # Setup guide plays on its own once in view: mid-typing, typed, then the AI chat.
    eval_js(ws, "document.querySelector('#install').scrollIntoView({behavior:'instant'}); true;")
    time.sleep(3)
    snap(ws, f"_qa_{prefix}_5_install_typing.png")
    wait_for(ws, "document.querySelector('#install')?.dataset.state === 'typed'", 90)
    time.sleep(0.6)
    snap(ws, f"_qa_{prefix}_5_install_typed.png")
    eval_js(ws, "document.querySelector('[data-chat]').scrollIntoView({block:'center', behavior:'instant'}); true;")
    wait_for(ws, "document.querySelector('[data-chat]')?.dataset.chat === 'done'", 60)
    time.sleep(0.8)
    snap(ws, f"_qa_{prefix}_6_ai_chat.png")
    eval_js(ws, "document.querySelector('#projects').scrollIntoView({behavior:'instant'}); true;")
    time.sleep(0.8)
    snap(ws, f"_qa_{prefix}_7_projects.png")
    eval_js(ws, "window.scrollTo(0, document.body.scrollHeight); true;")
    time.sleep(0.6)
    snap(ws, f"_qa_{prefix}_8_contact.png")


def wait_for(ws, expr: str, timeout: float):
    end = time.time() + timeout
    while time.time() < end:
        if eval_js(ws, expr):
            return
        time.sleep(0.5)
    raise RuntimeError(f"timed out waiting for: {expr}")


def main():
    srv, hp = capturar.start_static_server(DOCS)
    cp = capturar.free_port()
    ud = tempfile.mkdtemp(prefix="case-web-qa-")
    proc = subprocess.Popen(
        [
            capturar.find_browser(),
            "--headless=new",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--hide-scrollbars",
            "--no-first-run",
            "--no-default-browser-check",
            "--window-size=1440,900",
            f"--remote-debugging-port={cp}",
            f"--user-data-dir={ud}",
            f"http://127.0.0.1:{hp}/index.html",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    ws = None
    try:
        ws_url = None
        for _ in range(60):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{cp}/json/list", timeout=1) as r:
                    for tg in json.loads(r.read().decode()):
                        if tg.get("type") == "page" and "index.html" in tg.get("url", ""):
                            ws_url = tg["webSocketDebuggerUrl"]
                            break
                if ws_url:
                    break
            except Exception:
                time.sleep(0.1)

        if not ws_url:
            raise RuntimeError("Failed to connect to headless Chrome page")

        ws = capturar.MinimalWS("127.0.0.1", cp, "/" + ws_url.split("/", 3)[3])
        ws.call("Page.enable")
        ws.call(
            "Page.addScriptToEvaluateOnNewDocument",
            {
                "source": """
                window.__qaErrors = [];
                window.addEventListener('error', e => window.__qaErrors.push(String(e.message || e)));
                window.addEventListener('unhandledrejection', e => window.__qaErrors.push(String(e.reason || e)));
                """
            },
        )
        ws.call("Page.reload")
        ws.call(
            "Emulation.setDeviceMetricsOverride",
            {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False},
        )
        time.sleep(1.8)

        canvases = eval_js(ws, "document.querySelectorAll('canvas').length")
        h1_es = eval_js(ws, "document.querySelector('h1')?.innerText || ''")
        sections = eval_js(ws, "Array.from(document.querySelectorAll('main section[id], body section[id]')).map(s => s.id)")
        print(f"canvases={canvases}")
        print(f"ES H1={h1_es!r}")
        print(f"sections={sections}")
        missing = eval_js(ws, "['top','tars','case','projects','contact'].filter(id => !document.getElementById(id))")
        if missing:
            raise SystemExit(f"QA FAILED, missing anchors: {missing}")
        page_height_vh = eval_js(ws, "Math.round(document.body.scrollHeight / window.innerHeight * 10) / 10")
        print(f"page_height_screens={page_height_vh}")
        with urllib.request.urlopen(f"http://127.0.0.1:{hp}/case/index.html", timeout=5) as r:
            landing = r.read().decode("utf-8", "ignore")
        if "./assets/" not in landing:
            raise SystemExit("QA FAILED, docs/case/index.html is not the saved landing")
        print("case landing snapshot: OK")
        capture_page(ws, "d", 1.3)

        # Switch to EN and test mobile 390x844
        eval_js(
            ws,
            """(() => {
                const btns = Array.from(document.querySelectorAll('header button'));
                const enBtn = btns.find(b => b.innerText.trim().toUpperCase() === 'EN');
                if (enBtn) enBtn.click();
                window.scrollTo(0, 0);
                return Boolean(enBtn);
            })()""",
        )
        ws.call(
            "Emulation.setDeviceMetricsOverride",
            {"width": 390, "height": 844, "deviceScaleFactor": 2, "mobile": True},
        )
        time.sleep(1.2)
        h1_en = eval_js(ws, "document.querySelector('h1')?.innerText || ''")
        print(f"EN H1={h1_en!r}")
        capture_page(ws, "m", 1.3)

        errors = eval_js(ws, "window.__qaErrors || []")
        overflow_x = eval_js(ws, "document.documentElement.scrollWidth > window.innerWidth")
        print(f"mobile_overflow_x={overflow_x}")
        print(f"js_errors={errors}")

        if errors:
            raise SystemExit(f"QA FAILED with JS errors: {errors}")
        print("QA PASSED OK")
    finally:
        if ws:
            ws.close()
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
        srv.shutdown()
        shutil.rmtree(ud, ignore_errors=True)


if __name__ == "__main__":
    main()
