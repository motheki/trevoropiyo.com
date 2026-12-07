// GLSL for the hero orbit. Every material here renders into the composer's
// linear half-float buffer; values above 1.0 are what the bloom pass picks up.

const glsl = String.raw;

/** Logo face of a slab: unlit so brand colors stay exact, with a rim and sheen. */
export const faceVertex = glsl`
  uniform vec2 uHalfSize;

  varying vec2 vPoint;
  varying vec3 vNormal;
  varying vec3 vToCamera;

  void main() {
    // The back cap shares the front cap's outline; mirror it so the logo reads correctly from behind.
    vPoint = normal.z < 0.0 ? vec2(-position.x, position.y) : position.xy;
    // Shade the flat face as if it bulged slightly, so a highlight travels across it
    // as the slab turns instead of washing over the whole logo at once.
    vNormal = normalMatrix * (normal + vec3(position.xy / uHalfSize * 0.22, 0.0));
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vToCamera = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

export const faceFragment = glsl`
  uniform sampler2D uMap;
  uniform vec2 uHalfSize;
  uniform float uRadius;
  uniform vec2 uImageHalfSize;
  uniform vec3 uBackground;
  uniform vec3 uAccent;
  uniform float uGlow;
  uniform float uShine;
  uniform float uCeiling;
  uniform float uTime;
  uniform float uPhase;

  varying vec2 vPoint;
  varying vec3 vNormal;
  varying vec3 vToCamera;

  float roundedBox(vec2 point, vec2 halfSize, float radius) {
    vec2 q = abs(point) - halfSize + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  void main() {
    // Fit the image inside the face and letterbox the rest with the background.
    vec2 uv = vPoint / (2.0 * uImageHalfSize) + 0.5;
    vec2 edge = clamp(min(uv, 1.0 - uv) / max(fwidth(uv), 1e-5) + 0.5, 0.0, 1.0);
    vec4 texel = texture2D(uMap, uv);
    vec3 color = mix(uBackground, texel.rgb, texel.a * edge.x * edge.y);

    vec3 normal = normalize(vNormal);
    vec3 toCamera = normalize(vToCamera);
    float facing = max(dot(normal, toCamera), 0.0);
    color *= mix(0.3, 0.96, smoothstep(0.0, 0.75, facing));

    // Key-light highlight, strongest while the slab is turning.
    vec3 halfway = normalize(normalize(vec3(-0.45, 0.6, 0.66)) + toCamera);
    color += vec3(0.75, 0.9, 1.0) * pow(max(dot(normal, halfway), 0.0), 90.0) * uShine;

    // A soft band of light crossing the face every few seconds.
    float across = dot(vPoint, vec2(0.7071)) / (uHalfSize.x + uHalfSize.y);
    float sweep = fract(uTime * 0.09 + uPhase) * 6.0 - 1.5;
    color += vec3(0.6, 0.85, 1.0) * smoothstep(0.24, 0.0, abs(across - sweep)) * 0.06;
    // Logo tiles stay under 1.0, so a white logo never crosses the bloom threshold.
    color = min(color, vec3(uCeiling));

    // Rim line: faint at rest, overbright (so it blooms) while highlighted.
    float distanceToEdge = -roundedBox(vPoint, uHalfSize, uRadius);
    float rimWidth = 0.022 + 0.006 * uGlow;
    float rim = 1.0 - smoothstep(rimWidth - fwidth(distanceToEdge), rimWidth + fwidth(distanceToEdge), distanceToEdge);
    color = mix(color, uAccent * (0.5 + 1.25 * uGlow), rim * (0.32 + 0.68 * uGlow));

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Orbit trace: a faint line with a comet tail following its satellite. */
export const ringVertex = glsl`
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const ringFragment = glsl`
  uniform vec3 uColor;
  uniform float uHead;
  uniform float uGap;
  uniform float uHighlight;
  uniform float uReveal;

  varying vec2 vUv;

  const float TAU = 6.28318530718;

  void main() {
    float behind = mod(uHead - vUv.x * TAU, TAU);
    float ahead = TAU - behind;
    // Leave the line open where it would cut across the satellite's face.
    float open = smoothstep(uGap * 0.7, uGap * 1.4, min(behind, ahead));
    float tail = exp(-behind * 1.9);
    // Evenly spaced nodes, echoing the circuit traces in the central logo.
    float node = smoothstep(0.42, 0.5, abs(fract(vUv.x * 36.0) - 0.5)) * 0.1;
    float intensity = 0.11 + node + 0.14 * uHighlight + tail * (1.9 + 1.8 * uHighlight);

    gl_FragColor = vec4(uColor * intensity * open * uReveal, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Dust in the orbital plane; inner motes circle faster, as the satellites do. */
export const dustVertex = glsl`
  attribute float aSeed;

  uniform float uTime;
  uniform float uPointScale;
  uniform float uReveal;

  varying float vAlpha;
  varying float vSeed;

  void main() {
    float radius = position.x;
    float angle = position.y + uTime * 0.2 * pow(1.72 / radius, 1.5);
    vec4 viewPosition = modelViewMatrix * vec4(cos(angle) * radius, position.z, sin(angle) * radius, 1.0);
    gl_Position = projectionMatrix * viewPosition;

    float twinkle = 0.6 + 0.4 * sin(uTime * (0.7 + aSeed * 1.8) + aSeed * 40.0);
    float bright = step(0.9, aSeed);
    vAlpha = twinkle * uReveal * (0.32 + 0.95 * bright);
    vSeed = aSeed;
    gl_PointSize = uPointScale * (0.6 + aSeed * 0.9 + 0.5 * bright) / -viewPosition.z;
  }
`;

export const dustFragment = glsl`
  uniform vec3 uColor;

  varying float vAlpha;
  varying float vSeed;

  void main() {
    float falloff = smoothstep(1.0, 0.0, length(gl_PointCoord - 0.5) * 2.0);
    vec3 color = mix(uColor, vec3(1.0), vSeed * 0.6);
    gl_FragColor = vec4(color * falloff * falloff * vAlpha, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Soft light behind the central slab. */
export const haloVertex = ringVertex;

export const haloFragment = glsl`
  uniform vec3 uColor;
  uniform float uIntensity;

  varying vec2 vUv;

  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float glow = exp(-r * r * 7.0) * 0.5 + exp(-r * r * 28.0) * 0.55;
    // Fade to nothing before the quad's edge so no square outline shows.
    glow *= 1.0 - smoothstep(0.75, 1.0, r);
    gl_FragColor = vec4(uColor * glow * uIntensity, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Full-canvas backdrop: the page color with a glow centered on the system. */
export const backdropVertex = glsl`
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const backdropFragment = glsl`
  uniform vec3 uBase;
  uniform vec3 uGlow;
  uniform vec2 uCenter;
  uniform float uAspect;
  uniform float uRadius;
  uniform float uReveal;

  varying vec2 vUv;

  void main() {
    vec2 offset = vec2((vUv.x - uCenter.x) * uAspect, vUv.y - uCenter.y) / uRadius;
    float r2 = dot(offset, offset);
    vec3 color = uBase + uGlow * (0.6 * exp(-r2 * 2.6) + 0.3 * exp(-r2 * 12.0)) * uReveal;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Last pass. It replaces OutputPass: encodes to sRGB, dithers the dark
 * gradients, and fades the canvas edges to transparent so the scene melts
 * into the page behind it.
 */
export const FinishShader = {
  name: "OrbitFinishShader",
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    // How far the fade reaches in from the left, bottom, right and top edges.
    uFade: { value: [0.14, 0.14, 0.14, 0.14] },
  },
  vertexShader: glsl`
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: glsl`
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec4 uFade;

    varying vec2 vUv;

    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }

    void main() {
      vec3 sceneColor = max(texture2D(tDiffuse, vUv).rgb, 0.0);
      vec3 color = min(sRGBTransferOETF(vec4(sceneColor, 1.0)).rgb, 1.0);
      color += (hash(gl_FragCoord.xy + fract(uTime) * 71.0) - 0.5) * (2.0 / 255.0);

      vec2 fade = smoothstep(vec2(0.0), uFade.xy, vUv) * smoothstep(vec2(0.0), uFade.zw, 1.0 - vUv);
      float alpha = fade.x * fade.y;
      gl_FragColor = vec4(color * alpha, alpha);
    }
  `,
};
