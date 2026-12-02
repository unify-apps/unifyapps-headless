import os,sys
from playwright.sync_api import sync_playwright
CHROMIUM="/opt/ua-browser/chrome-headless-shell"
U=os.environ["SECRET_AFE_ORBIT_UAT_TEST_USER_USERNAME"]; P=os.environ["SECRET_AFE_ORBIT_UAT_TEST_USER_PASSWORD"]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROMIUM,args=["--no-sandbox","--no-zygote","--disable-dev-shm-usage"])
    c=b.new_context(viewport={"width":1400,"height":900})
    pg=c.new_page()
    pg.goto("https://orbit.uat.unifyapps.com/login", wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(2000)
    try:
        pg.get_by_text("Login with credentials", exact=False).first.click()
    except Exception as e:
        print("clickskip",e)
    pg.wait_for_timeout(2000)
    pg.fill("input#root\\.username, input[name='root.username']", U)
    pg.fill("input#root\\.password, input[name='root.password']", P)
    pg.get_by_role("button", name="Login").first.click()
    for _ in range(30):
        pg.wait_for_timeout(1000)
        if "login" not in pg.url:
            break
    pg.wait_for_timeout(2000)
    print("FINAL", pg.url, file=sys.stderr)
    at=None
    for ck in c.cookies():
        if ck["name"]=="_at":
            at=ck["value"]
    if at:
        sys.stdout.write(at)
    else:
        print("NO_COOKIE", file=sys.stderr); print("BODY", pg.inner_text("body")[:400], file=sys.stderr)
    b.close()
