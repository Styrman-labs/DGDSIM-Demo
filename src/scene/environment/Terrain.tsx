import { useMemo } from 'react';
import { Color, Float32BufferAttribute, PlaneGeometry, type MeshStandardMaterial } from 'three';
import { cabin, terrainHeight, trailDistance } from './terrainShape';
import { noiseGLSL } from './Sky';

// Keep the turf in world units so orbiting never changes grass scale.
const turf: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  shader.vertexShader =
    'attribute float trail; varying vec3 ground; varying float trailDist;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n ground=position; trailDist=trail;',
    );
  shader.fragmentShader =
    'varying vec3 ground; varying float trailDist;\n' +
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
    float cut=.5+.5*sin(p.x*.87+.28*p.y+.4*patchiness);
    float dapple=noise2(p*.19+2.7*patchiness);
    float blades=noise2(p*vec2(13.,29.));
    float yard=distance(p,vec2(${cabin.x.toFixed(1)},${cabin.z.toFixed(1)}));
    float woodland=smoothstep(6.,17.,abs(p.y)+patchiness*2.);
    float path=1.-smoothstep(.59,.98,trailDist+patchiness*.27+(blades-.5)*.11);
    float dust=hash(floor(p*82.));
    float near=1.-smoothstep(2.,22.,distance(cameraPosition,ground));
    float tone=.62+patchiness*.35+.09*cut+(dust-.5)*near*.21;
    tone+=.27*(blades-.5)*near+.13*(dapple-.5);
    tone*=1.-woodland*(.46-.31*dapple);
    tone*=.56+.44*smoothstep(2.2,4.5,yard);
    // Ambient occlusion at the two banks and local course furniture.
    tone*=.86+.14*smoothstep(-.1,.65,noise2(p*.075)-.1);
    tone*=.46+.54*smoothstep(.15,.83,distance(p,vec2(-73.58,-2.16)));
    tone*=.58+.42*smoothstep(.42,1.65,distance(p,vec2(75.,0.)));
    vec3 fair=mix(vec3(.068,.165,.042),vec3(.217,.327,.072),cut*.33+patchiness*.3);
    vec3 grass=mix(fair,mix(vec3(.062,.126,.019),vec3(.27,.247,.067),dapple)*(.52+patchiness),rough);
    float apron=length((p-vec2(-75.,0.))*vec2(.65,1.));
    grass=mix(grass,vec3(.23,.18,.095),1.-smoothstep(1.2,2.1,apron+patchiness*.32));
    grass=mix(grass,vec3(.26,.205,.135)*(1.13+blades*.52),path);
    float edge=ground.y+.075*(patchiness-.6);
    grass=mix(grass,vec3(.22,.16,.098),1.-smoothstep(-.39,-.06,edge));
    grass=mix(grass,vec3(.069,.084,.056),1.-smoothstep(-.52,-.35,edge));
    diffuseColor.rgb*=grass*tone;
  `,
    );
};

export function Terrain() {
  const mesh = useMemo(() => {
    // Concentrate vertices on the course and thin them out on the perimeter.
    const g = new PlaneGeometry(2, 2, 300, 184).rotateX(-Math.PI / 2);
    const p = g.attributes.position!;
    const colors = [],
      trails = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getZ(i);
      const x = u * 130 + u ** 7 * 61,
        z = v * 56 + v ** 5 * 135;
      const h = terrainHeight(x, z);
      p.setXYZ(i, x, h, z);
      trails.push(trailDistance(x, z));
      const tint = new Color(1, 1, 1).multiplyScalar(0.98 - 0.38 * Math.min(1, Math.max(0, h / 8)));
      colors.push(tint.r, tint.g, tint.b);
    }
    g.setAttribute('trail', new Float32BufferAttribute(trails, 1));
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
