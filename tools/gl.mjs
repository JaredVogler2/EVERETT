// Browser test harness only. CI can use a system Mesa/EGL implementation
// where SwiftShader is unavailable. Both exercise the real WebGL2 renderer.
//   LIBGL_ALWAYS_SOFTWARE=1 EGL_PLATFORM=surfaceless LP_NUM_THREADS=2 EVERETT_GL=mesa node tools/look.mjs ...
export const angle = [
  ...(process.env.EVERETT_GL === 'mesa' ? ['--use-gl=angle', '--use-angle=gl-egl', '--ozone-platform=headless'] : ['--use-angle=swiftshader']),
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server',
];
export const slow = Number(process.env.EVERETT_TEST_TIMEOUT) || 0;
