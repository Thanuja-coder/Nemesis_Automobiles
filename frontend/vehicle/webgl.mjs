export function gpuRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false })
  if (!gl) return null
  const program = gl.createProgram()
  function shader(type, src) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
    gl.attachShader(program, sh)
    gl.deleteShader(sh)
  }
  shader(
    gl.VERTEX_SHADER,
    `
  precision highp float;
  attribute vec3 pos, normal;
  attribute vec4 base;
  uniform vec4 rot;
  uniform vec3 offset3, lens;
  uniform vec3 style3;
  varying mediump vec3 rgb;
  void main(){
    vec3 p=pos+offset3;
    float x=rot.x*p.x+rot.y*p.z;
    float z=rot.x*p.z-rot.y*p.x;
    float depth=z*rot.z+p.y*rot.w;
    float clip=1.0-depth/lens.z;
    gl_Position=vec4(x*lens.x,(p.y*rot.z-z*rot.w)*lens.y-.02*clip,-depth/lens.z,clip);
    vec3 n=vec3(rot.x*normal.x+rot.y*normal.z,normal.y,rot.x*normal.z-rot.y*normal.x);
    float f=rot.z*n.z+rot.w*n.y;
    if(f<0.0)n=-n;
    float a=abs(f),edge=1.0-min(1.0,a),r=2.0*n.y*a-rot.w;
    float stripe=max(0.0,1.0-abs(r-.44)*5.8),soft=max(0.0,1.0-abs(r-.83)*2.7);
    float light=.32+.57*max(0.0,dot(n,vec3(-.38,.78,.41)))+.18*max(0.0,n.x)+.12*max(0.0,n.y)+base.w*(soft*.32+stripe*.22);
    float g=base.w*(28.0*soft+86.0*stripe*stripe+44.0*edge*edge+max(0.0,n.y)*8.0);
    float warm=max(0.0,n.x-.57)*max(0.0,1.0-abs(r+.16)*2.7)*base.w*138.0;
    if(base.w>1.5){light=1.38;g=15.0;}
    vec3 lit=base.rgb*light+vec3(1.0,1.04,1.09)*g+vec3(1.0,.37,.08)*warm;
    rgb=mix(lit*style3.x,vec3(255.0,101.0,24.0),style3.y)/255.0;
    if(style3.z>0.0)rgb=vec3(style3.z/255.0,0.0,0.0);
  }`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `precision mediump float; varying mediump vec3 rgb; void main(){gl_FragColor=vec4(rgb,1.0);}`,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.disable(gl.DITHER)
  const attrs = ['pos', 'normal', 'base'].map((k) => gl.getAttribLocation(program, k))
  for (let k of attrs) gl.enableVertexAttribArray(k)
  const [rot, offset, lens, style] = ['rot', 'offset3', 'lens', 'style3'].map((k) =>
    gl.getUniformLocation(program, k),
  )
  const cache = new Map()
  function upload(key, type, data) {
    if (!cache.has(key)) {
      const b = gl.createBuffer()
      gl.bindBuffer(type, b)
      gl.bufferData(type, type === gl.ARRAY_BUFFER ? data : new Uint16Array(data), gl.STATIC_DRAW)
      cache.set(key, b)
    } else gl.bindBuffer(type, cache.get(key))
  }
  function render(nodes, A, hit) {
    const { cx, cy, cz, C, S, cp, sp, distance, scale, w, h, isolated, selected, spread } = A
    gl.viewport(0, 0, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(rot, C, S, cp, sp)
    gl.uniform3f(lens, (2 * scale) / w, (2 * scale) / h, distance)
    const shift = isolated ? 0 : spread
    for (let i = 0; i < nodes.length; i++) {
      const o = nodes[i],
        hot = o.id === selected
      if (isolated && !hot) continue
      upload(o.coords, gl.ARRAY_BUFFER, o.coords)
      upload(o.faces, gl.ELEMENT_ARRAY_BUFFER, o.faces)
      for (let j = 0; j < 3; j++)
        gl.vertexAttribPointer(attrs[j], j === 2 ? 4 : 3, gl.FLOAT, false, 40, j * 12)
      gl.uniform3f(
        offset,
        shift * o.shift[0] - cx,
        shift * o.shift[1] - cy,
        shift * o.shift[2] - cz,
      )
      gl.uniform3f(style, selected && !hot ? 0.59 : 1, hot && !isolated ? 0.65 : 0, hit ? i + 1 : 0)
      gl.drawElements(gl.TRIANGLES, o.faces.length, gl.UNSIGNED_SHORT, 0)
    }
    if (hit) {
      const pixel = new Uint8Array(4)
      gl.readPixels(hit.x, h - 1 - hit.y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      render(nodes, A, null)
      return pixel[0]
    }
  }
  return {
    render,
    dispose() {
      for (const b of cache.values()) gl.deleteBuffer(b)
      cache.clear()
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
