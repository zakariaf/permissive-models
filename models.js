// Renders the model list from models.json. The same markup is already in
// index.html (written by render.py), so the page works without this script.
// Keep this template in step with card() in render.py.
"use strict";

function esc(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

function score(v) {
  return v === null || v === undefined ? "n/a" : v.toFixed(4);
}

function int(n) {
  return n.toLocaleString("en-US");
}

function card(m) {
  var live = m.status === "live";
  var langs = m.languages.join(", ");
  if (m.untested_languages.length) {
    langs += " (untested on real text: " + m.untested_languages.join(", ") + ")";
  }
  var facts = [
    ["Task", m.task],
    ["Labels", m.labels.join(", ")],
    ["Languages", langs],
    ["Licence", m.licence],
    ["Size", int(m.parameters) + " parameters"],
    ["Base model", m.base_model + " (" + m.base_model_licence + ")"]
  ];
  var out = [
    '<article class="model" id="' + esc(m.name) + '">',
    "<!-- numbers from " + esc(m.source) + " -->",
    "<h3>" + esc(m.name) + ' <span class="badge ' + esc(m.status) + '">' +
      (live ? "Live" : "Coming") + " · v" + esc(m.version) + "</span></h3>"
  ];
  if (m.next_version) {
    out.push('<p class="next">Version ' + esc(m.next_version) + " is in preparation.</p>");
  }
  out.push("<p>" + esc(m.summary) + "</p>");
  out.push('<dl class="facts">');
  facts.forEach(function (f) { out.push("<dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd>"); });
  out.push("</dl>");
  if (m.scores.length) {
    var rivals = m.rivals;
    out.push('<div class="table-wrap"><table>');
    out.push("<caption>" + esc(m.metric) + " on held-out test sets, all scored by us with the same script</caption>");
    out.push('<thead><tr><th scope="col">Test set</th><th scope="col">Lang</th>' +
      '<th scope="col" class="num">n</th><th scope="col" class="num">This model</th>' +
      rivals.map(function (r) { return '<th scope="col" class="num">' + esc(r.short) + "</th>"; }).join("") +
      "</tr></thead>");
    out.push("<tbody>");
    m.scores.forEach(function (s) {
      out.push('<tr><th scope="row">' + esc(s.test_set) + "</th><td>" + esc(s.lang) + "</td>" +
        '<td class="num">' + int(s.n) + '</td><td class="num">' + score(s.score) + "</td>" +
        rivals.map(function (r) { return '<td class="num">' + score(s.rivals[r.id]) + "</td>"; }).join("") +
        "</tr>");
    });
    out.push("</tbody></table></div>");
    out.push('<p class="small">' +
      rivals.map(function (r) { return esc(r.short) + " is " + esc(r.id) + ": " + esc(r.note); }).join("; ") +
      ".</p>");
  } else {
    out.push('<p class="small">No scores yet. They will be published with the model card.</p>');
  }
  out.push('<p class="caveat"><strong>Caveat:</strong> ' + esc(m.caveat) + "</p>");
  if (live) {
    var url = esc(m.url);
    out.push('<p class="links"><a href="' + url + '">Model page on Hugging Face</a> · ' +
      'questions go to its <a href="' + url + '/discussions">Community tab</a></p>');
  } else {
    out.push('<p class="links">Not published yet.</p>');
  }
  out.push("</article>");
  return out.join("\n");
}

function render(data) {
  return data.models.map(card).join("\n");
}

if (typeof document !== "undefined") {
  var list = document.getElementById("model-list");
  if (list && window.fetch) {
    fetch("models.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) { list.innerHTML = render(data); })
      .catch(function () { /* keep the copy rendered into the HTML */ });
  }
} else if (typeof module !== "undefined") {
  module.exports = { render: render };
}
