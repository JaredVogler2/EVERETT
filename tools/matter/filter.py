"""Check two visible seams with the actual ground GLSL on a local ES 3 driver.

EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 python3 tools/matter/filter.py
Uses the host's EGL and GL dispatch libraries. No display or game process required.
"""
from ctypes import CDLL, POINTER, c_int, c_uint, c_char_p, c_void_p, create_string_buffer
from pathlib import Path
from struct import pack

egl, gl = CDLL("libEGL.so.1"), CDLL("libGL.so.1")
I, U, P, D = c_int, c_uint, c_char_p, c_void_p
ip = POINTER(I)
WIDTH, HEIGHT = 256, 64
TEX, ARRAY = 0x0DE1, 0x8C1A
RED, R8, R16F, BYTE, HALF = 0x1903, 0x8229, 0x822D, 0x1401, 0x140B


def fn(f, result, *args):
    f.restype, f.argtypes = result, args
    return f


def attributes(*values):
    return (I * (len(values) + 1))(*values, 0x3038)


def shader(kind, source):
    s = fn(gl.glCreateShader, U, U)(kind)
    fn(gl.glShaderSource, None, U, I, POINTER(P), ip)(s, 1, P(source.encode()), None)
    gl.glCompileShader(s)
    ok = I()
    fn(gl.glGetShaderiv, None, U, U, ip)(s, 0x8B81, ok)
    if not ok.value:
        log = create_string_buffer(4096)
        fn(gl.glGetShaderInfoLog, None, U, I, ip, P)(s, len(log), None, log)
        raise ValueError(log.value)
    return s


def draw(fragment):
    vs = shader(0x8B31, """#version 300 es
    void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }
    """)
    fs = shader(0x8B30, "#version 300 es\nprecision highp float;\nout vec4 color;\n" + fragment)
    p = fn(gl.glCreateProgram, U)()
    gl.glAttachShader(p, vs)
    gl.glAttachShader(p, fs)
    gl.glLinkProgram(p)
    ok = I()
    fn(gl.glGetProgramiv, None, U, U, ip)(p, 0x8B82, ok)
    if not ok.value:
        log = create_string_buffer(4096)
        fn(gl.glGetProgramInfoLog, None, U, I, ip, P)(p, len(log), None, log)
        raise ValueError(log.value)
    gl.glUseProgram(p)
    gl.glViewport(0, 0, WIDTH, HEIGHT)
    gl.glDrawArrays(4, 0, 3)
    pixels = create_string_buffer(WIDTH * HEIGHT * 4)
    fn(gl.glReadPixels, None, I, I, I, I, U, U, D)(0, 0, WIDTH, HEIGHT, 0x1908, BYTE, pixels)
    if gl.glGetError():
        raise RuntimeError("Invalid draw")
    return pixels.raw


def texture(target, mip=False):
    t = U()
    fn(gl.glGenTextures, None, I, POINTER(U))(1, t)
    gl.glBindTexture(target, t)
    gl.glTexParameteri(target, 0x2801, 0x2703 if mip else 0x2601)
    gl.glTexParameteri(target, 0x2800, 0x2601)
    gl.glPixelStorei(0x0CF5, 1)


def depths():
    # Magnify the difference between adjacent soundings into the full display range.
    for fmt, ty, data in [(R8, BYTE, bytes((225, 231))), (R16F, HALF, pack("ee", 225/255, 231/255))]:
        texture(TEX)
        fn(gl.glTexImage2D, None, U, I, I, I, I, I, U, U, P)(TEX, 0, fmt, 2, 1, 0, RED, ty, data)
        row = draw("""
        uniform highp sampler2D bed;
        void main(){
          float depth=texture(bed,vec2(.25+.5*gl_FragCoord.x/256.,.5)).r;
          color=vec4((depth*255.-225.)/6.,0.,0.,1.);
        }
        """)[:4*WIDTH:4]
        count, jump = len(set(row)), max(abs(x-y) for x, y in zip(row, row[1:]))
        print("R8" if fmt == R8 else "R16F", count, "levels, largest jump", jump)
        if fmt == R16F and (count < 100 or jump > 6):
            raise AssertionError("Stepped shoal chart")


def sand():
    # The footprint stays smaller than a texel. Paint all the smaller mips
    # bright red to catch filtering across a change of texture coordinates.
    texture(ARRAY, mip=True)
    image = fn(gl.glTexImage3D, None, U, I, I, I, I, I, I, U, U, P)
    for i in range(9):
        size = 256 >> i
        image(ARRAY, i, R8, size, size, 1, 0, RED, BYTE, bytes([224 if i else 24])*size*size)
    source = (Path(__file__).resolve().parents[2] / "src/render/paint.ts").read_text()
    start = source.index("void groundSamples(")
    scatter = source[start:source.index("\n}", start)+2]
    old = """
    void groundSamples(float w,out vec2 ta,out vec2 tb,out float shift){
      float i=floor(w); shift=smoothstep(.25,.75,fract(w));
      ta=sin(vec2(3.,7.)*i)*3.7; tb=sin(vec2(3.,7.)*(i+1.))*3.7;
    }
    """
    for sharp in [1, 4]:
        gl.glTexParameteri(ARRAY, 0x84FE, sharp)
        for label, code in [("old", old), ("game", scatter)]:
            rgba = draw(code + """
            uniform highp sampler2DArray tex;
            void main(){
              vec2 g=vec2(6.,-32.)+gl_FragCoord.xy*vec2(.0017,.0023),gx=dFdx(g),gy=dFdy(g);
              float w=(gl_FragCoord.x+(gl_FragCoord.y-.5)*.7)/35., shift;
              vec2 ta,tb; groundSamples(w,ta,tb,shift);
              vec2 r=vec2(1./2.48);
              #define S(t) textureGrad(tex,vec3(g*r+t,0.),gx*r,gy*r).r
              float red=mix(S(ta),S(tb),shift);
              vec2 expected=mix(sin(vec2(3.,7.)*floor(w)),sin(vec2(3.,7.)*(floor(w)+1.)),smoothstep(.25,.75,fract(w)))*3.7;
              color=vec4(red,step(.00002,length(mix(ta,tb,shift)-expected)),0.,1.);
            }
            """)
            wrong = sum(abs(v-24) > 1 for v in rgba[::4])
            changed = sum(v > 0 for v in rgba[1::4])
            print(label, sharp, "x anisotropy,", wrong, "coarse samples,", changed, "changed blends of", WIDTH*HEIGHT)
            if changed or (label == "game" and wrong):
                raise AssertionError("Ground blend mismatch")


def main():
    d = fn(egl.eglGetDisplay, D, D)(None)
    if not fn(egl.eglInitialize, I, D, ip, ip)(d, None, None):
        raise RuntimeError("No EGL display. Try EGL_PLATFORM=surfaceless")
    config, count = D(), I()
    attrs = attributes(0x3033, 1, 0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8)
    fn(egl.eglChooseConfig, I, D, ip, POINTER(D), I, ip)(d, attrs, config, 1, count)
    if not count.value:
        raise RuntimeError("No RGB8 EGL pbuffer configuration")
    context = fn(egl.eglCreateContext, D, D, D, D, ip)(d, config, None, attributes(0x3098, 3))
    size = attributes(0x3057, WIDTH, 0x3056, HEIGHT)
    surface = fn(egl.eglCreatePbufferSurface, D, D, D, ip)(d, config, size)
    if not surface or not context or not fn(egl.eglMakeCurrent, I, D, D, D, D)(d, surface, surface, context):
        raise RuntimeError("Needs OpenGL ES 3 with a pbuffer")
    print(fn(gl.glGetString, P, U)(0x1F01), gl.glGetString(0x1F02))
    depths()
    if b"GL_EXT_texture_filter_anisotropic" not in gl.glGetString(0x1F03):
        raise RuntimeError("No anisotropic filtering")
    sand()
    fn(egl.eglTerminate, I, D)(d)


if __name__ == "__main__":
    main()
