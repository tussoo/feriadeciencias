"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, OrbitControls, useAnimations, useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

type MorphMesh = THREE.Mesh & { morphTargetDictionary?: Record<string, number>; morphTargetInfluences?: number[] };

function MendiaModel({ speaking }: { speaking: boolean }) {
  const holder = useRef<THREE.Group>(null!);
  const { scene, animations } = useGLTF("/assets/mendia.glb");
  const model = useMemo(() => scene.clone(true), [scene]);
  const { actions } = useAnimations(animations, holder);
  const normalized = useMemo(() => {
    const box = new THREE.Box3().setFromObject(model); const size = box.getSize(new THREE.Vector3()); const center = box.getCenter(new THREE.Vector3());
    const scale = size.y > 0 ? 3.18 / size.y : 1;
    return { scale, position: new THREE.Vector3(-center.x * scale, -box.min.y * scale - 1.5, -center.z * scale) };
  }, [model]);
  const mouthTargets = useMemo(() => {
    const targets: { mesh: MorphMesh; index: number }[] = [];
    model.traverse((child) => { const mesh = child as MorphMesh; if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return; Object.entries(mesh.morphTargetDictionary).forEach(([name, index]) => { if (/(mouth|jaw|viseme|aa|open)/i.test(name)) targets.push({ mesh, index }); }); });
    return targets;
  }, [model]);
  useEffect(() => { Object.values(actions).forEach((action) => action?.reset().fadeIn(.3).play()); return () => Object.values(actions).forEach((action) => action?.stop()); }, [actions]);
  useFrame(({ clock }) => { const value = speaking ? .25 + Math.abs(Math.sin(clock.getElapsedTime() * 13)) * .72 : 0; mouthTargets.forEach(({ mesh, index }) => { if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[index] = value; }); });
  return <group ref={holder} rotation={[0, .12, 0]}><primitive object={model} scale={normalized.scale} position={normalized.position} /></group>;
}

export default function Avatar3D({ speaking }: { speaking: boolean }) {
  return <div className="avatar3d" aria-label="Avatar 3D de MendIA"><Canvas camera={{ position: [0, .25, 5.2], fov: 32 }} dpr={[1, 1.7]}>
    <color attach="background" args={["#c5edf0"]} /><ambientLight intensity={1.5}/><directionalLight position={[3,4,4]} intensity={2}/><pointLight position={[-4,2,3]} color="#0bbbc2" intensity={12}/>
    <Float speed={1.5} rotationIntensity={.08} floatIntensity={.2}><MendiaModel speaking={speaking}/></Float><Environment preset="park"/><OrbitControls enableZoom={false} enablePan={false} minAzimuthAngle={-.42} maxAzimuthAngle={.42} minPolarAngle={1.25} maxPolarAngle={1.8}/>
  </Canvas><span className={speaking ? "status speaking" : "status"}>{speaking ? "Hablando" : "En línea"}</span></div>;
}

useGLTF.preload("/assets/mendia.glb");
