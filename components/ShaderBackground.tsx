
import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const CausticMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uResolution: { value: new THREE.Vector2(0, 0) },
    uColor1: { value: new THREE.Color('#F0FDFA') }, // Pale Mint
    uColor2: { value: new THREE.Color('#FFFFFF') }, // Pure White
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec2 uMouse;
    uniform vec2 uResolution;
    uniform vec3 uColor1;
    uniform vec3 uColor2;
    varying vec2 vUv;

    // Standard Hash functions
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    // Domain Warped Noise
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.0;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = vUv;
      float aspect = uResolution.x / uResolution.y;
      vec2 p = (uv - 0.5) * 2.0;
      p.x *= aspect;

      // Interaction
      vec2 m = (uMouse - 0.5) * 2.0;
      m.x *= aspect;
      float dist = length(p - m);
      float mouseForce = smoothstep(0.8, 0.0, dist) * 0.15;

      // Caustic logic with domain warping
      vec2 q = vec2(fbm(p + uTime * 0.05), fbm(p + vec2(1.0)));
      vec2 r = vec2(fbm(p + 4.0 * q + uTime * 0.02 + mouseForce), fbm(p + 4.0 * q + vec2(2.4, 1.2)));
      
      float f = fbm(p + 4.0 * r);
      
      // High-key lighting caustics
      float intensity = smoothstep(0.4, 0.5, f);
      intensity = pow(intensity, 4.0) * 0.6;

      vec3 color = mix(uColor1, uColor2, intensity + 0.5);
      
      // Subtle gradient towards edges
      color *= (1.0 - length(uv - 0.5) * 0.3);

      gl_FragColor = vec4(color, 1.0);
    }
  `
};

const Plane: React.FC<{ mousePos: { x: number, y: number } }> = ({ mousePos }) => {
  const mesh = useRef<THREE.Mesh>(null!);
  const { size } = useThree();
  
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      ...CausticMaterial,
      uniforms: {
        ...CausticMaterial.uniforms,
        uResolution: { value: new THREE.Vector2(size.width, size.height) },
      }
    });
  }, [size]);

  useFrame((state) => {
    if (mesh.current) {
      material.uniforms.uTime.value = state.clock.getElapsedTime();
      material.uniforms.uMouse.value.x = mousePos.x / size.width;
      material.uniforms.uMouse.value.y = 1.0 - mousePos.y / size.height;
    }
  });

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
};

interface ShaderBackgroundProps {
  mousePos: { x: number; y: number };
  active: boolean;
}

const ShaderBackground: React.FC<ShaderBackgroundProps> = ({ mousePos, active }) => {
  return (
    <div className={`transition-opacity duration-1000 ${active ? 'opacity-100' : 'opacity-40'}`}>
      <Canvas 
        camera={{ position: [0, 0, 1] }} 
        style={{ width: '100vw', height: '100vh' }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
      >
        <Plane mousePos={mousePos} />
      </Canvas>
    </div>
  );
};

export default ShaderBackground;
