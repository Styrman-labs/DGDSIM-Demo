import { useMemo } from 'react';
import { getDiscGeometry } from './discGeometry';

interface DiscMeshProps {
  color?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  castShadow?: boolean;
}

/** A disc mesh using the shared lathe geometry. Flat in the XZ plane by default. */
export function DiscMesh({
  color = '#f2f2f0',
  roughness = 0.35,
  metalness = 0.08,
  emissive,
  emissiveIntensity = 0,
  opacity = 1,
  castShadow = false,
}: DiscMeshProps) {
  const geometry = useMemo(() => getDiscGeometry(), []);

  return (
    <mesh geometry={geometry} castShadow={castShadow}>
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? color}
        emissiveIntensity={emissiveIntensity}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
}
