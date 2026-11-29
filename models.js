// Renders the model list from models.json. The same markup is already in
// index.html (written by render.py), so the page works without this script.
// Keep this template in step with card() in render.py.
"use strict";

function esc(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}

// A score cell; style.css draws a bar under it from --v.
// "trail" marks our score where a rival scores higher on the same row.
function cell(v, ours, trail) {
  if (v === null || v === undefined) return '<td class="num na">n/a</td>';
  var s = v.toFixed(4);
  var cls = "num bar" + (ours ? " ours" : "") + (trail ? " trail" : "");
  return '<td class="' + cls + '" style="--v:' + s + '">' + s + "</td>";
}

function int(n) {
  return n.toLocaleString("en-US");
}

function card(m) {
  var live = m.status === "live";
  var langs = m.languages.join(", ");
  if (m.languages_note) {
    langs += " (" + m.languages_note + ")";
  } else if (m.untested_languages.length) {
    langs += " (no human-labelled test set: " + m.untested_languages.join(", ") + ")";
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
    '<article class="model ' + esc(m.status) + '" id="' + esc(m.name) + '">',
    "<!-- numbers from " + esc(m.source) + " -->",
    '<header class="model-head">',
    '<h3><span class="model-name">' + esc(m.name) + '</span> <span class="badge ' + esc(m.status) + '">' +
      (live ? "Live" : "Coming") + " · v" + esc(m.version) + "</span></h3>"
  ];
  if (m.note) {
    out.push('<p class="next">' + esc(m.note) + "</p>");
  }
  out.push("</header>");
  out.push('<p class="summary">' + esc(m.summary) + "</p>");
  out.push('<dl class="facts">');
  facts.forEach(function (f) { out.push("<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>"); });
  out.push("</dl>");
  if (m.scores.length) {
    var rivals = m.rivals;
    out.push('<div class="table-wrap"><table class="scores">');
    out.push("<caption>" + esc(m.metric) + " on held-out test sets, all scored by us with the same script</caption>");
    out.push('<thead><tr><th scope="col">Test set</th><th scope="col" class="num">This model</th>' +
      rivals.map(function (r) { return '<th scope="col" class="num">' + esc(r.short) + "</th>"; }).join("") +
      "</tr></thead>");
    out.push("<tbody>");
    m.scores.forEach(function (s) {
      var others = rivals.map(function (r) { return s.rivals[r.id]; });
      var trail = others.some(function (o) { return o !== null && o !== undefined && o > s.score; });
      out.push('<tr><th scope="row">' + esc(s.test_set) +
        '<span class="meta">' + esc(s.lang) + " · n = " + int(s.n) + "</span></th>" +
        cell(s.score, true, trail) +
        others.map(function (o) { return cell(o); }).join("") +
        "</tr>");
    });
    out.push("</tbody></table></div>");
    if (rivals.length) {
      out.push('<p class="small">' +
        rivals.map(function (r) { return esc(r.short) + " is " + esc(r.id) + ": " + esc(r.note); }).join("; ") +
        ".</p>");
    } else if (m.rivals_note) {
      out.push('<p class="small">' + esc(m.rivals_note) + "</p>");
    }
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
