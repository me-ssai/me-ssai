/* Live GitHub data for mesai.com.au: repos, contribution heatmap, latest push.
   Uses the public GitHub REST API (no token) and caches results for 30 minutes. */
(function () {
  var USER = "me-ssai";
  var HIDE = { "me-ssai": true, "Problem_01": true, "Problems": true, "New-folder": true, "myapp": true, "github-learning": true, "Problem-solving-": true };
  var NAMES = { "Inference_engine_assign2": "Inference Engine", "learning-handwriting-recog-ai": "Handwriting Recognition AI", "nextjs-dashboard": "Next.js Dashboard", "psv2csv": "psv2csv", "CtrlValue": "CtrlValue" };
  var TTL = 30 * 60 * 1000;
  var DESC = { "nextjs-dashboard": "Full-stack dashboard with auth and server-side data, deployed on Vercel." };

  var LANG = {
    "C#": "#178600", Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a", HTML: "#e34c26",
    CSS: "#563d7c", SCSS: "#c6538c", Java: "#b07219", Kotlin: "#A97BFF", C: "#555555", PureBasic: "#5a6986",
    Svelte: "#ff3e00", Dockerfile: "#384d54", PowerShell: "#012456", PLpgSQL: "#336790", Go: "#00ADD8"
  };

  function cached(key, url) {
    try {
      var hit = JSON.parse(sessionStorage.getItem(key) || "null");
      if (hit && Date.now() - hit.t < TTL) return Promise.resolve(hit.v);
    } catch (e) {}
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (v) { try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v: v })); } catch (e) {} return v; });
  }

  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    var units = [[31536000, "year"], [2592000, "month"], [604800, "week"], [86400, "day"], [3600, "hour"], [60, "minute"]];
    for (var i = 0; i < units.length; i++) {
      var n = Math.floor(s / units[i][0]);
      if (n >= 1) return n + " " + units[i][1] + (n > 1 ? "s" : "") + " ago";
    }
    return "just now";
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pretty(name) { return name.replace(/[-_]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }).replace(/\bAi\b/g, "AI"); }

  /* Repo cards */
  var repoBoxes = document.querySelectorAll("[data-gh-repos]");
  if (repoBoxes.length) {
    cached("gh-repos", "https://api.github.com/users/" + USER + "/repos?sort=pushed&per_page=100")
      .then(function (repos) {
        repos = repos.filter(function (r) { return !r.fork && !r.archived && !HIDE[r.name]; });
        repoBoxes.forEach(function (box) {
          var limit = +box.dataset.limit || repos.length;
          box.innerHTML = repos.slice(0, limit).map(function (r) {
            var color = LANG[r.language] || "#8a8378";
            return '<a class="repo" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">' +
              '<div class="repo-top"><span class="repo-name">' + esc(NAMES[r.name] || pretty(r.name)) + '</span><span class="repo-go">↗</span></div>' +
              '<p class="repo-desc">' + esc(r.description || DESC[r.name] || "Work in progress.") + "</p>" +
              '<div class="repo-meta mono">' +
                (r.language ? '<span><i style="background:' + color + '"></i>' + esc(r.language) + "</span>" : "") +
                (r.stargazers_count ? "<span>★ " + r.stargazers_count + "</span>" : "") +
                (r.homepage ? '<span class="live-tag">live site</span>' : "") +
                "<span>updated " + ago(r.pushed_at) + "</span>" +
              "</div></a>";
          }).join("");
          box.classList.add("loaded");
        });
      })
      .catch(function () {
        repoBoxes.forEach(function (box) {
          box.innerHTML = '<p class="gh-fallback">Couldn\'t reach GitHub just now. <a href="https://github.com/' + USER + '?tab=repositories" target="_blank" rel="noopener">See my repositories on GitHub ↗</a></p>';
        });
      });
  }

  /* Contribution heatmap (last 12 months) */
  var heat = document.querySelector("[data-gh-heatmap]");
  if (heat) {
    cached("gh-contrib", "https://github-contributions-api.jogruber.de/v4/" + USER + "?y=last")
      .then(function (data) {
        var days = data.contributions || [];
        if (!days.length) throw new Error("empty");
        var pad = new Date(days[0].date + "T00:00:00").getDay();
        var cells = "";
        for (var p = 0; p < pad; p++) cells += '<i class="pad"></i>';
        days.forEach(function (d) {
          cells += '<i class="l' + d.level + '" title="' + d.count + " contribution" + (d.count === 1 ? "" : "s") + " on " + d.date + '"></i>';
        });
        heat.querySelector(".heat-grid").innerHTML = cells;
        var total = heat.querySelector("[data-gh-total]");
        if (total) total.textContent = data.total && data.total.lastYear != null ? data.total.lastYear : days.reduce(function (a, d) { return a + d.count; }, 0);
        heat.classList.add("loaded");
        var sc = heat.querySelector(".heat-scroll");
        if (sc) sc.scrollLeft = sc.scrollWidth;
      })
      .catch(function () { heat.classList.add("failed"); });
  }

  /* Latest public push */
  var last = document.querySelectorAll("[data-gh-last]");
  if (last.length) {
    cached("gh-events", "https://api.github.com/users/" + USER + "/events/public?per_page=30")
      .then(function (events) {
        var push = events.filter(function (e) { return e.type === "PushEvent" || e.type === "CreateEvent" || e.type === "PullRequestEvent"; })[0];
        var text = push ? "last public commit " + ago(push.created_at) + " · " + (push.repo.name === USER + "/" + USER ? "this site" : push.repo.name.split("/")[1]) : "building in private repos lately";
        last.forEach(function (el) { el.textContent = text; });
      })
      .catch(function () { last.forEach(function (el) { el.textContent = "github.com/" + USER; }); });
  }
})();
