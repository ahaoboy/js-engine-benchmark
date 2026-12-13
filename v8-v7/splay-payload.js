// Standalone companion to Splay. Use the original tree implementation but
// make the values observable across searches, rotations and removals.
(function (report) {
  function populated(depth, id) {
    if (depth === 0) {
      return { array: [id, id + 1, id + 2, id + 3], string: 'item-' + id };
    }
    return {
      left: populated(depth - 1, id * 2),
      right: populated(depth - 1, id * 2 + 1)
    };
  }

  function leaf(value, path) {
    while (value.left) {
      value = (path & 1) ? value.right : value.left;
      path >>>= 1;
    }
    return value;
  }

  function mix(hash, value) {
    return ((hash * 31) + value) | 0;
  }

  function read(hash, value) {
    if (value.left) return read(read(hash, value.left), value.right);
    for (var i = 0; i < value.array.length; i++) {
      hash = mix(hash, value.array[i]);
    }
    for (var j = 0; j < value.string.length; j++) {
      hash = mix(hash, value.string.charCodeAt(j));
    }
    return hash;
  }

  function batch(seed, full) {
    var tree = new SplayTree();
    var keys = [];
    var hash = seed;
    // Full-period permutation modulo 2^16. No key repeats in this batch.
    function insert(slot) {
      seed = (seed * 25173 + 13849) & 65535;
      keys[slot] = seed;
      tree.insert(seed, full ? populated(4, seed) : GeneratePayloadTree(4, String(seed)));
    }

    for (var i = 0; i < 256; i++) insert(i);
    for (var step = 0; step < 1024; step++) {
      var slot = seed >>> 8;
      var key = keys[slot];
      var value = tree.find(key).value;
      var path = (key >>> 4) & 15;
      var selected = leaf(value, path);
      var sibling = leaf(value, path ^ 8);
      var before = sibling.array[0];
      selected.array[0] += step + 1;

      // Move another node to the root before retrieving the edited record.
      tree.find(keys[(slot + 1) & 255]);
      var removed = tree.remove(key);
      if (removed.key !== key || leaf(removed.value, path) !== selected ||
          selected === sibling || selected.array === sibling.array ||
          sibling.array[0] !== before) {
        throw new Error('Splay payload identity or isolation failed');
      }
      hash = read(mix(hash, key), full ? removed.value : selected);
      insert(slot);
    }

    var sorted = tree.exportKeys();
    if (sorted.length !== keys.length) throw new Error('Wrong Splay tree size');
    for (var k = 0; k < sorted.length; k++) {
      if (k && sorted[k - 1] >= sorted[k]) throw new Error('Unsorted Splay keys');
      hash = read(mix(hash, sorted[k]), tree.find(sorted[k]).value);
    }
    return hash;
  }

  function measure(name, full, expected) {
    var seeds = [17, 12345, 54321];
    function run() {
      for (var i = 0; i < seeds.length; i++) {
        var checksum = batch(seeds[i], full);
        if (checksum !== expected[i]) {
          throw new Error(name + ' seed ' + seeds[i] + ' checksum ' + checksum);
        }
      }
    }
    run();
    var start = +new Date();
    var count = 0;
    do {
      run();
      count += seeds.length;
      var elapsed = +new Date() - start;
    } while (elapsed < 1000);
    report(name + ': ' + (count * 1000 / elapsed).toFixed(2) + ' batches/s');
  }

  measure('SplayPayloadEdit', false, [1811402356, 183495307, 516377734]);
  measure('SplayPayloadScan', true, [694333559, 1961883051, 371344995]);
})(typeof print === 'function' ? print : function (line) { console.log(line); });
