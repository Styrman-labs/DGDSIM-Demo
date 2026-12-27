import { useMemo } from 'react';
import { Color, Float32BufferAttribute, PlaneGeometry, type MeshStandardMaterial } from 'three';
import { terrainHeight } from './terrainShape';
import { noiseGLSL } from './Sky';

// Keep the turf in world units so orbiting never changes grass scale.
const turf: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  shader.vertexShader =
    'varying vec3 ground;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ground=position;');
  shader.fragmentShader =
    'varying vec3 ground;\n' +
    noiseGLSL +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `
    #include <color_fragment>
    vec2 p=ground.xz;
    float patchiness=noise2(p*.44)+.45*noise2(p*1.8);
    float width=8.+2.8*sin(p.x*.095)+1.2*sin(p.x*.28)+patchiness*.6;
    float rough=smoothstep(width-.3,width+.4,abs(p.y));
    rough*=smoothstep(6.,10.,distance(p,vec2(75.,0.)));
    float cut=.5+.5*sin(p.x*1.2+.22*p.y);
    float dust=hash(floor(p*82.));
    float near=1.-smoothstep(2.,22.,distance(cameraPosition,ground));
    float tone=.66+patchiness*.27+.15*cut+(dust-.5)*near*.24;
    // Ambient occlusion at the two banks and local course furniture.
    tone*=1.-.49*smoothstep(7.,15.,abs(p.y)+patchiness*1.7);
    tone*=.46+.54*smoothstep(.15,.83,distance(p,vec2(-73.58,-2.16)));
    tone*=.58+.42*smoothstep(.42,1.65,distance(p,vec2(75.,0.)));
    vec3 fair=mix(vec3(.057,.147,.044),vec3(.195,.307,.063),cut*.33+patchiness*.3);
    vec3 grass=mix(fair,vec3(.101,.161,.031)*(.4+patchiness),rough);
    float apron=length((p-vec2(-75.,0.))*vec2(.65,1.));
    grass=mix(grass,vec3(.23,.18,.095),1.-smoothstep(1.2,2.1,apron+patchiness*.32));
    grass=mix(grass,vec3(.21,.17,.13),1.-smoothstep(-.4,.06,ground.y));
    diffuseColor.rgb*=grass*tone;
  `,
    );
};

export function Terrain() {
  const mesh = useMemo(() => {
    // Concentrate vertices on the course and thin them out on the perimeter.
    const g = new PlaneGeometry(2, 2, 300, 184).rotateX(-Math.PI / 2);
    const p = g.attributes.position!;
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getZ(i);
      const x = u * 130 + u ** 7 * 61,
        z = v * 56 + v ** 5 * 135;
      const h = terrainHeight(x, z);
      p.setXYZ(i, x, h, z);
      const tint = new Color(1, 1, 1).multiplyScalar(0.98 - 0.38 * Math.min(1, Math.max(0, h / 8)));
      colors.push(tint.r, tint.g, tint.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={mesh} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} onBeforeCompile={turf} />
    </mesh>
  );
}
