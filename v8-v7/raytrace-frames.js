// Use the original ray tracer, but consume every pixel after rendering.
(function () {
  var RT = Flog.RayTracer;
  var width = 20;
  var height = 20;

  function makeScene(t) {
    var scene = new RT.Scene();
    scene.camera = new RT.Camera(
      new RT.Vector(t * 0.25, 0, -15),
      new RT.Vector(-0.2, 0, 5),
      new RT.Vector(0, 1, 0)
    );
    scene.background = new RT.Background(new RT.Color(0.5, 0.5, 0.5), 0.4);
    scene.shapes.push(new RT.Shape.Plane(
      new RT.Vector(0.1, 0.9, -0.5).normalize(), 1.2,
      new RT.Material.Chessboard(new RT.Color(1, 1, 1), new RT.Color(0, 0, 0),
                                 0.2, 0, 1, 0.7)
    ));
    scene.shapes.push(new RT.Shape.Sphere(
      new RT.Vector(-1.5 + t * 0.2, 1.5, 2), 1.5,
      new RT.Material.Solid(new RT.Color(t * 0.1, 0.5, 0.5), 0.3, 0, 0, 2)
    ));
    scene.shapes.push(new RT.Shape.Sphere(
      new RT.Vector(1, 0.25 + t * 0.15, 1), 0.5,
      new RT.Material.Solid(new RT.Color(0.9, 0.9, 0.9), 0.1, 0, 0, 1.5)
    ));
    scene.lights.push(new RT.Light(new RT.Vector(5 - t, 10, -1),
                                  new RT.Color(0.8, 0.8, 0.8)));
    scene.lights.push(new RT.Light(new RT.Vector(-3, 5, -15),
                                  new RT.Color(0.8, 0.8, 0.8), 100));
    return scene;
  }

  function render(t) {
    var scene = makeScene(t);
    var engine = new RT.Engine({
      canvasWidth: width, canvasHeight: height, pixelWidth: 1, pixelHeight: 1,
      renderDiffuse: true, renderShadows: true, renderHighlights: true,
      renderReflections: true, rayDepth: 2
    });
    var pixels = new Array(width * height * 3);
    var index = 0;
    for (var y = 0; y < height; y++) {
      for (var x = 0; x < width; x++) {
        var ray = scene.camera.getRay(x / width * 2 - 1, y / height * 2 - 1);
        var color = engine.getPixelColor(ray, scene);
        pixels[index++] = color.red;
        pixels[index++] = color.green;
        pixels[index++] = color.blue;
      }
    }
    return pixels;
  }

  function checkFrame(t, expected) {
    var pixels = render(t);
    var hash = 0;
    for (var i = 0; i < width * height * 3; i++) {
      var value = pixels[i];
      if (!(value >= 0 && value <= 1)) throw new Error('Invalid channel at ' + i);
      // Quantize before hashing so small floating-point differences are harmless.
      hash = (hash * 31 + Math.round(value * 255)) | 0;
    }
    if (hash !== expected) {
      throw new Error('RayTrace frame ' + t + ' checksum ' + hash);
    }
  }

  // One still and four animation frames per respective invocation.
  // sqrt(1 * 4) seconds gives 100 times the geometric mean of the frame rates.
  new BenchmarkSuite('RayTraceFrames', 2000000, [
    new Benchmark('RayTraceImage', function () {
      checkFrame(0, 818824622);
    }),
    new Benchmark('RayTraceAnimation', function () {
      checkFrame(1, 1813272011);
      checkFrame(2, 99518367);
      checkFrame(3, -2085184363);
      checkFrame(4, 11550965);
    })
  ]);
})();
