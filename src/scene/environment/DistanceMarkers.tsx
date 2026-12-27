import markerFont from 'three/examples/fonts/ttf/kenpixel.ttf?url';
import { Text } from '@react-three/drei';
import { useMemo } from 'react';

interface DistanceMarkersProps {
  maxDistance?: number;
  interval?: number;
  fairwayWidth?: number;
}

/**
 * Fairway distance markers: a subtle painted line across the fairway plus
 * small sign posts at the right edge, readable from the tee.
 */
export function DistanceMarkers({
  maxDistance = 150,
  interval = 20,
  fairwayWidth = 25,
}: DistanceMarkersProps) {
  const markers = useMemo(() => {
    const result: number[] = [];
    for (let distance = interval; distance <= maxDistance; distance += interval) {
      result.push(distance);
    }
    return result;
  }, [maxDistance, interval]);

  return (
    <group>
      {markers.map((distance) => (
        <group key={`marker-${distance}`}>
          {/* Painted line across the fairway */}
          <mesh position={[distance, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.09, fairwayWidth]} />
            <meshStandardMaterial color="#e8ece6" transparent opacity={0.28} />
          </mesh>

          {/* Sign post at the right rough edge */}
          <group position={[distance, 0, fairwayWidth / 2 + 3.4]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.04, 1.1, 8]} />
              <meshStandardMaterial color="#6b6f73" roughness={0.7} metalness={0.3} />
            </mesh>
            <group position={[0, 1.22, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.78, 0.5, 0.035]} />
                <meshStandardMaterial color="#20402a" roughness={0.65} />
              </mesh>
              <Text
                font={markerFont}
                position={[0, 0.02, 0.022]}
                fontSize={0.26}
                color="#f2f5ef"
                anchorX="center"
                anchorY="middle"
                outlineWidth={0.008}
                outlineColor="#101d14"
              >
                {distance}
              </Text>
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
