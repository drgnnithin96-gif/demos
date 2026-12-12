/* Demo build: no passcodes, no online store. Every page opens straight away with sample data kept in this browser only. */
window.NGO_DB = { url: "", key: "" };
window.NGO_ACCESS = { team: [], partners: {}, funders: {} };
(function () {
  window.ngoHash = async function () { return ""; };
  window.ngoGate = function () { return Promise.resolve(); };
  window.ngoSignIn = function () { return Promise.resolve("aw"); };
  window.ngoSignOut = function () { location.href = (document.querySelector('base') ? '' : '') + location.pathname.replace(/(schooltrack|sfvt|funders)\/.*$/, ''); };

  function banner() {
    if (document.getElementById("demo-band")) return;
    var b = document.createElement("div");
    b.id = "demo-band";
    b.setAttribute("role", "note");
    b.style.cssText = "position:sticky;top:0;z-index:9999;background:#b45309;color:#fff;font:600 13px/1.4 system-ui,sans-serif;padding:6px 12px;text-align:center";
    b.innerHTML = "DEMO with dummy data. Names, places, numbers and photos are made up. Not an official tool of any organisation.";
    document.body.insertBefore(b, document.body.firstChild);
    var f = document.createElement("footer");
    f.style.cssText = "margin:2rem 0 1rem;padding:12px;text-align:center;font:13px/1.5 system-ui,sans-serif;color:#555;border-top:1px solid #ddd";
    f.innerHTML = "Built by Dr Nithin G N for community health programmes run by the organisation. This public copy is a demo with dummy data. "
      + "<a href=\"https://www.linkedin.com/in/dr-nithin-g-n-868808218/\" target=\"_blank\" rel=\"noopener\">LinkedIn</a>";
    document.body.appendChild(f);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banner); else banner();
})();
