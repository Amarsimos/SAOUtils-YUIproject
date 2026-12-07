// Seedling's own asynchronous API stream activity (com.amarsimos.widget.seedling/qml/api.js).
const fs = require("fs");
const path = require("path");
const qt = require("../qt");
let lastRequest = null;
function FakeXHR() {
    lastRequest = this;
    this.readyState = 0;
    this.status = 0;
    this.responseText = "";
}
FakeXHR.LOADING = 3;
FakeXHR.DONE = 4;
FakeXHR.prototype.open = function(method, url) { this.method = method; this.url = url; };
FakeXHR.prototype.setRequestHeader = function() {};
FakeXHR.prototype.send = function() {};
FakeXHR.prototype.abort = function() {};

const box = { console, XMLHttpRequest: FakeXHR };
qt.run(fs.readFileSync(path.join(__dirname, "..", "..", "com.amarsimos.widget.seedling", "qml", "api.js"), "utf8").replace(/^\.pragma library\s*$/m, ""), box);
let activity = 0;
let deltas = 0;
let finished = 0;
box.request({ provider: "openai", apiKey: "test", model: "test" }, "system", "user", 32,
    () => deltas++, () => finished++, () => activity++);
lastRequest.readyState = FakeXHR.LOADING;
lastRequest.status = 200;
lastRequest.responseText = 'data: {"choices":[{"delta":{"reasoning_content":"thinking"}}]}\n';
lastRequest.onreadystatechange();
if (activity !== 1 || deltas !== 0 || finished !== 0)
    throw new Error("reasoning-only response data must reset the timeout without being treated as content: " + JSON.stringify({ activity, deltas, finished }));
console.log("1 passed, 0 failed");
