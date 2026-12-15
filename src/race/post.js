// Picture pipeline: the toon scene (linear colour, HDR) → a second pass with view normal / depth / object id →
// ink outlines where they jump, bloom for glowing toys, a little grading → sRGB. `ss` = supersampling (1 live, 2 render).
// Line width is relative to the picture, so a 360 px preview looks like the 1080 px video.
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export function createPost(THREE, renderer, W, H, { ss = 1 } = {}) {
  const w = Math.round(W * ss);
  const h = Math.round(H * ss);
  const color = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: ss > 1 ? 0 : 4 });
  const gbuf = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0, 0.5, 1.0);

  const idMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uId: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float part;
      uniform float uId;
      varying vec3 vN; varying vec3 vP; flat varying float vId;
      void main() {
        vec4 p = vec4( position, 1.0 );
        vec3 n = normal;
        float id = uId + part * 0.137;
        #ifdef USE_INSTANCING
          mat3 im = mat3( instanceMatrix );
          n = im * ( n / vec3( dot( im[0], im[0] ), dot( im[1], im[1] ), dot( im[2], im[2] ) ) );
          p = instanceMatrix * p;
          id += float( gl_InstanceID ) * 0.731;
        #endif
        vec4 mv = modelViewMatrix * p;
        vP = mv.xyz;
        vN = normalMatrix * n;
        vId = id;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; flat varying float vId;
      void main() {
        vec3 n = normalize( vN );
        if ( dot( n, vP ) > 0.0 ) n = -n;
        gl_FragColor = vec4( n.xy, -vP.z, vId );
      }`,
  });
  idMat.onBeforeRender = (r, s, c, g, object) => {
    idMat.uniforms.uId.value = object.id + 1;
    idMat.uniformsNeedUpdate = true;
  };

  const u = {
    tColor: { value: color.texture },
    tG: { value: gbuf.texture },
    uPx: { value: new THREE.Vector2(1 / w, 1 / h) },
    uLine: { value: 1 },
    uInk: { value: new THREE.Color(0x241a3a) },
    uInkAmount: { value: 1 },
    uSat: { value: 1.08 },
    uVignette: { value: 0.22 },
  };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: u,
      defines: { SS: Math.max(1, Math.round(ss)) },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform sampler2D tColor, tG;
        uniform vec2 uPx;
        uniform float uLine, uInkAmount, uSat, uVignette;
        uniform vec3 uInk;
        vec4 G( vec2 uv ) { vec4 g = texture2D( tG, uv ); if ( g.z <= 0.0 ) g.z = 60.0; return g; }
        vec3 N( vec4 g ) { return vec3( g.xy, sqrt( max( 0.0, 1.0 - dot( g.xy, g.xy ) ) ) ); }
        float ink( vec2 uv ) {
          vec4 c = G( uv );
          float fade = clamp( 1.15 - c.z * 0.22, 0.35, 1.0 ); // thinner lines far away
          float r = uLine * fade;
          float outer = 0.0, inner = 0.0;
          for ( int i = 0; i < 4; i ++ ) {
            float a = float( i ) * 0.7854;
            vec2 d = vec2( cos( a ), sin( a ) ) * uPx;
            vec4 p = G( uv + d * r ), q = G( uv - d * r );
            if ( abs( p.w - c.w ) > 0.01 || abs( q.w - c.w ) > 0.01 ) outer = 1.0;
            float k = abs( 1.0 / p.z + 1.0 / q.z - 2.0 / c.z ) * c.z; // 0 on any plane
            outer = max( outer, smoothstep( 0.05, 0.09, k ) );
            vec4 p2 = G( uv + d * r * 0.6 ), q2 = G( uv - d * r * 0.6 );
            inner = max( inner, smoothstep( 0.25, 0.5, 1.0 - dot( N( p2 ), N( q2 ) ) ) );
          }
          return max( outer, inner * 0.6 ) * mix( 0.55, 1.0, fade );
        }
        vec3 shade( vec2 uv ) {
          vec3 col = texture2D( tColor, uv ).rgb;
          float e = ink( uv ) * uInkAmount;
          return mix( col, mix( col * 0.16, uInk, 0.55 ), e );
        }
        void main() {
          vec3 col = vec3( 0.0 );
          for ( int y = 0; y < SS; y ++ ) for ( int x = 0; x < SS; x ++ )
            col += min( shade( vUv + ( vec2( x, y ) - 0.5 * float( SS - 1 ) ) * uPx ), vec3( 1.3 ) );
          col /= float( SS * SS );
          float l = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
          col = max( vec3( 0.0 ), mix( vec3( l ), col, uSat ) );
          col = min( col, 0.8 + 0.2 * tanh( max( vec3( 0.0 ), col - 0.8 ) / 0.2 ) ); // soft shoulder, keeps toy colours
          vec2 q = vUv - 0.5;
          col *= 1.0 - uVignette * smoothstep( 0.25, 0.85, length( q * vec2( 0.9, 1.0 ) ) );
          gl_FragColor = vec4( col, 1.0 );
          #include <colorspace_fragment>
        }`,
    }),
  );
  quad.frustumCulled = false;
  const qs = new THREE.Scene();
  qs.add(quad);
  const qc = new THREE.Camera();
  const black = new THREE.Color(0);
  const prev = new THREE.Color();

  return {
    uniforms: u,
    /** noInk: objects left out of the outline pass (transparent parts, light cones…) */
    render(scene, camera, { noInk = [], glow = 0, line = 1 } = {}) {
      u.uLine.value = Math.max(0.75, (line * w) / 480);
      renderer.setRenderTarget(color);
      renderer.clear();
      renderer.render(scene, camera);

      const bg = scene.background;
      const vis = noInk.map((o) => o.visible);
      noInk.forEach((o) => (o.visible = false));
      scene.background = null;
      scene.overrideMaterial = idMat;
      const autoShadow = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.getClearColor(prev);
      const pa = renderer.getClearAlpha();
      renderer.setClearColor(black, 0);
      renderer.setRenderTarget(gbuf);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setClearColor(prev, pa);
      renderer.shadowMap.autoUpdate = autoShadow;
      scene.overrideMaterial = null;
      scene.background = bg;
      noInk.forEach((o, i) => (o.visible = vis[i]));

      if (glow > 0.001) {
        bloom.strength = glow;
        bloom.render(renderer, null, color, 0, false);
      }
      renderer.setRenderTarget(null);
      renderer.render(qs, qc);
    },
    dispose() {
      color.dispose();
      gbuf.dispose();
      bloom.dispose();
    },
  };
}
