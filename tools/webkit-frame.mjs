// The WPE development browser can return the *previous* WebGL frame under
// the latest DOM on a paused canvas. Two animation frames and even gl.finish
// do not fix it. Read the presented buffer synchronously, while still in the
// same task as the draw, and display those exact bytes at the canvas's place
// under the native UI. For diagnostic screenshots only. Never used in play.
export function installProof() {
  let copy;
  globalThis.freezeFrame = async (source, gl) => {
    if (!source.isConnected || gl.canvas !== source || gl.getParameter(gl.FRAMEBUFFER_BINDING)) {
      throw new Error('Expected the on-screen framebuffer');
    }
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Reading the frame failed');
    const frame = new ImageData(w, h);
    for (let j = 0; j < h; j++) {
      frame.data.set(pixels.subarray(j * w * 4, (j + 1) * w * 4), (h - 1 - j) * w * 4);
    }
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d', { willReadFrequently: true }).putImageData(frame, 0, 0);
    const img = new Image();
    img.src = canvas.toDataURL('image/png');
    img.setAttribute('aria-hidden', 'true');
    img.id = 'proof';
    const {x, y, width, height} = source.getBoundingClientRect();
    Object.assign(img.style, {position:'fixed',left:x+'px',top:y+'px',width:width+'px',height:height+'px',pointerEvents:'none'});
    await img.decode();
    copy?.remove();
    source.after(img);
    copy = img;
  };
}
