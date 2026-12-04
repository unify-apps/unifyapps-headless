// Signs in to the QA tenant using a username/password secret, picking the PASSWORD
// identity provider explicitly (the plugin's snippet takes objects[0], which on this
// tenant is the SAML provider). Prints only the provider id it used, then the _at value
// on stdout for the caller to pipe into login.mjs. No credential is printed.
const T = process.env.THE_TENANT || "qa.unifyapps.com";
const uid = Object.keys(process.env).find((k) => /^SECRET_.*_USERNAME$/.test(k)) || "";
const pid = Object.keys(process.env).find((k) => /^SECRET_.*_PASSWORD$/.test(k)) || "";
const u = uid ? process.env[uid] : "";
const p = pid ? process.env[pid] : "";
if (!u || !p) throw new Error("no USERNAME/PASSWORD variable on this secret");

const idpBody = {
  id: "fetchIDPs",
  context: { appName: "auth_by_unifyapps", resourceName: "auth_by_unifyapps_fetch_identity_providers" },
  inputs: {
    triggerInputCondition: {
      filters: [
        { property: "type", filter: { operator: "EQUAL", value: "PASSWORD" } },
        { filter: { value: "OPEN_ID", operator: "EQUAL" }, property: "type" },
        { filter: { value: "SAML", operator: "EQUAL" }, property: "type" },
        { filter: { value: "BIOMETRIC", operator: "EQUAL" }, property: "type" },
      ],
      operator: "OR",
    },
    sortBy: [],
  },
};
const idpRes = await fetch("https://" + T + "/auth/workflow/execute/node", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(idpBody),
});
const idp = await idpRes.json().catch(() => null);
const all = (idp && idp.response && idp.response.objects) || [];
const providers = all.filter((o) => o.type === "PASSWORD" && o.active !== false);
if (!providers.length) throw new Error(T + " offered no PASSWORD identity provider (" + idpRes.status + ")");

let token = "";
let used = "";
for (const provider of providers) {
  const loginRes = await fetch("https://" + T + "/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identityProviderId: provider.id, formData: { username: u, password: p } }),
  });
  const jar = (loginRes.headers.getSetCookie ? loginRes.headers.getSetCookie() : []).join("; ");
  const m = jar.match(/(?:^|[;\s])_at=([^;]+)/);
  if (m) {
    token = m[1];
    used = provider.id;
    break;
  }
}
if (!token) throw new Error("signing in to " + T + " gave no session on any PASSWORD provider");
process.stderr.write("provider=" + used + " name=" + (providers.find((x) => x.id === used) || {}).name + "\n");
process.stdout.write(token);
