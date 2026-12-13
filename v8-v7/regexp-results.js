// Standalone companion to RegExp. The runner reports 100 * reference / usec,
// so a reference of 10000 gives completed batches per second.
new BenchmarkSuite('RegExpResults', 10000, [
  new Benchmark('RegExpResults', runRegExpResults, setupRegExpResults)
]);

var regExpInputs;

function setupRegExpResults() {
  // Use a local generator so input sizes and content do not depend on suite order.
  var seed = 1729;
  function next() {
    seed = (seed * 16807) % 2147483647;
    return seed;
  }

  var sections = ['orders', 'users', 'caf\u00e9', 'images', '\u691c\u7d22'];
  regExpInputs = [];
  for (var batch = 0; batch < 4; batch++) {
    var lines = [];
    var source = [];
    var count = 48 + next() % 64;
    for (var i = 0; i < count; i++) {
      var id = next() % 100000;
      var section = sections[next() % sections.length];
      var method = next() % 4 ? 'GET' : 'POST';
      var path = '/api/' + section + '/' + id;
      if (next() % 2) path += '/items/' + i;
      if (next() % 3) path += '?page=' + i + '&sort=date';
      var status = next() % 7 ? 200 : 404;
      lines.push(next() % 13 ? method + ' ' + path + ' HTTP/1.1 ' + status
                             : 'invalid record');

      var name = 'handler_' + id;
      source.push(next() % 3 ? 'function ' + name + '(req) { return req.id; }'
                             : 'var ' + name + ' = function () {};');
    }
    regExpInputs.push({
      log: lines.join(batch % 2 ? '\r\n' : '\n'),
      source: source.join('\n')
    });
  }
}

function runRegExpResults() {
  var request = /^([A-Z]+) ([^? ]+)(?:\?\S*)? HTTP\/[\d.]+ (\d{3})$/;
  var segment = /\/\d+(?=\/|$)/g;
  var declaration = /\bfunction\s+([\w$]+)\s*\(/g;
  var report = [];
  for (var i = 0; i < regExpInputs.length; i++) {
    var input = regExpInputs[i];
    var lines = input.log.split(/\r?\n/);
    for (var j = 0; j < lines.length; j++) {
      var match = request.exec(lines[j]);
      if (match) {
        var route = match[2].replace(segment, '/:id');
        report.push(match[3] + ' ' + match[1] + ' ' + route);
      }
    }
    var hit;
    var previousEnd = 0;
    while ((hit = declaration.exec(input.source)) !== null) {
      if (hit.index < previousEnd || !hit[0].length ||
          declaration.lastIndex !== hit.index + hit[0].length) {
        throw new Error('RegExpResults invalid global match');
      }
      previousEnd = declaration.lastIndex;
      report.push(hit.index + ' ' + hit[1]);
    }
  }

  // Include every output character. A length check alone misses wrong captures
  // and same-length substitutions. Keep the check inside every measured run.
  var text = report.join('\n');
  var hash = 0;
  for (var k = 0; k < text.length; k++) {
    hash = (hash * 31 + text.charCodeAt(k)) | 0;
  }
  if (hash !== -1047827699) {
    throw new Error('RegExpResults checksum mismatch: ' + hash);
  }
}
