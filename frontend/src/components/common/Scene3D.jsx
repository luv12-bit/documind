import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshDistortMaterial, Sphere, Stars } from '@react-three/drei';
import * as THREE from 'three';

/** Floating, slowly-morphing translucent sphere */
function FloatingSphere() {
  const meshRef = useRef();
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    meshRef.current.rotation.x = t * 0.15;
    meshRef.current.rotation.y = t * 0.10;
    meshRef.current.position.y = Math.sin(t * 0.6) * 0.3;
  });
  return (
    <Sphere ref={meshRef} args={[1.6, 128, 128]} position={[0, 0, 0]}>
      <MeshDistortMaterial
        color="#6366f1"
        attach="material"
        distort={0.45}
        speed={2}
        roughness={0}
        metalness={0.1}
        transparent
        opacity={0.55}
        envMapIntensity={0.8}
      />
    </Sphere>
  );
}

/** Small orbiting satellite ring */
function OrbitRing() {
  const groupRef = useRef();
  useFrame((state) => {
    groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.5;
    groupRef.current.rotation.x = Math.PI / 3;
  });

  const torusGeom = useMemo(
    () => new THREE.TorusGeometry(2.6, 0.03, 16, 120),
    []
  );

  return (
    <group ref={groupRef}>
      <mesh geometry={torusGeom}>
        <meshStandardMaterial color="#a855f7" transparent opacity={0.5} />
      </mesh>
      {/* Second ring slightly tilted */}
      <mesh geometry={torusGeom} rotation={[0, 0, Math.PI / 4]}>
        <meshStandardMaterial color="#818cf8" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

/** Particle cloud */
function ParticleField() {
  const count = 600;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 20;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 20;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    return arr;
  }, []);

  const pointsRef = useRef();
  useFrame((state) => {
    pointsRef.current.rotation.y = state.clock.getElapsedTime() * 0.03;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#c4b5fd" size={0.04} transparent opacity={0.7} sizeAttenuation />
    </points>
  );
}

export default function Scene3D() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 60 }}
      style={{ position: 'absolute', inset: 0 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={2} color="#818cf8" />
      <pointLight position={[-5, -3, -3]} intensity={1} color="#a855f7" />
      <Stars radius={80} depth={50} count={3000} factor={3} saturation={0} fade speed={0.8} />
      <ParticleField />
      <OrbitRing />
      <FloatingSphere />
    </Canvas>
  );
}
