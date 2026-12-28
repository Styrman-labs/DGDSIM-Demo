import { LAKE_LEVEL_M } from './terrainShape';
import { useMemo } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute, DoubleSide } from 'three';
import { fbm2, smoothstep } from './noise';
import { noiseGLSL, SUN } from './Sky';

// A ring of folded rock faces. Separate silhouettes keep their parallax
// from the basket, elevated views and both sides of the course.
function ridge(layer: number) {
  const count = 820;
  const rows = 19;
  const points: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const radius = [530, 355, 235][layer]!;
  const seed = layer * 17;
  const shade = new Color(['#58627d', '#4c6375', '#2a565a'][layer]!);
  const gold = new Color(['#d59477', '#c28975', '#6a8873'][layer]!);
  const pale = new Color('#ffe6d2');
  const haze = new Color('#ffd1a3');
  for (let i = 0; i <= count; i++) {
    const a = (2 * Math.PI * i) / count;
    const x = Math.cos(a),
      z = Math.sin(a);
    const summit = fbm2(x * 6, z * 6, seed + 14, 6);
    const mass = Math.abs(Math.sin(a * 4 + 0.3 + layer * 2)) * 0.045;
    const elevation =
      (0.01 + summit * 0.27 + mass + Math.abs(Math.sin(a * 12)) * 0.026) *
      [0.88, 0.5, 0.21][layer]!;
    const towardSun = Math.pow(Math.max(0, x * SUN.x + z * SUN.z), 5);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const rough = fbm2(x * 22 + v * 1.9, z * 22 + v * 1.8, seed + 8, 5) - 0.5;
      const depth = radius * (0.75 + v * 0.25 + 0.16 * rough + 0.05 * summit);
      const h = radius * (elevation * v + 0.13 * rough * (1 - v)) - 18 * (1 - v);
      points.push(depth * x, h, depth * z);
      const face = fbm2(x * 17 + v * 2, z * 17 + v, seed + 2, 4);
      const light = smoothstep(0.32, 0.68, face);
      const rock = shade.clone().lerp(gold, light * 0.65);
      if (!layer) {
        const snow = smoothstep(0.166, 0.174, h / radius + rough * 0.087 + 0.039 * light);
        rock.lerp(pale, snow * (0.55 + light * 0.45));
      }
      rock.lerp(haze, 0.08 + towardSun * 0.14 + 0.55 * (1 - v) ** 4);
      colors.push(rock.r, rock.g, rock.b);
      const k = i * (rows + 1) + j;
      if (i < count && j < rows)
        indices.push(k, k + 1, k + rows + 1, k + 1, k + rows + 2, k + rows + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  // Light individual crags, keeping snow patches broken across the ridgeline.
  const rock = geo.toNonIndexed();
  rock.computeVertexNormals();
  const c = rock.attributes.color!,
    normal = rock.attributes.normal!;
  for (let i = 0; i < c.count; i++) {
    const warm = Math.max(0, normal.getZ(i) * 0.78 + normal.getY(i) * 0.3);
    const k = 0.74 + 0.48 * warm;
    c.setXYZ(i, c.getX(i) * (k + warm * 0.3), c.getY(i) * k, c.getZ(i) * (0.91 + 0.15 * warm));
  }
  geo.dispose();
  return rock;
}

const lakeVert = /* glsl */ `
  varying vec3 wp;
  void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`;
const lakeFrag = /* glsl */ `
  uniform vec3 sun;
  varying vec3 wp;
  ${noiseGLSL}
  void main(){
    vec3 d=normalize(wp-cameraPosition);
    float shore=fbm(wp.xz*.08);
    vec2 ripples=vec2(wp.x-0.28*wp.z,wp.z);
    float broad=noise2(ripples*vec2(.52,3.8));
    float waves=noise2(ripples*vec2(1.7,14.)+broad*2.)-.5;
    float dist=length(wp-cameraPosition);
    float clarity=1.-smoothstep(24.,138.,dist);
    float ripple=(waves*.12+broad*.044-.022)*clarity;
    float glint=pow(max(0.,dot(normalize(d.xz),normalize(sun.xz))),18.);
    float f=clamp(-d.y*2.7+ripple,0.,1.);
    vec3 lake=mix(vec3(.39,.60,.69),vec3(.044,.27,.31),f);
    float treeLine=fbm(normalize(d.xz)*19.)*.094+.055;
    float reflection=1.-smoothstep(treeLine-.04,treeLine+.03,-d.y+ripple);
    lake=mix(lake,vec3(.225,.335,.329)+.16*shore,reflection*.64);
    lake+=vec3(.14,.14,.12)*(shore-.45+waves*clarity);
    lake+=vec3(.35,.15,.06)*glint*(1.-f);
    lake+=smoothstep(.30,.48,waves)*(.15+.95*glint)*vec3(1.,.83,.57)*clarity;
    lake=mix(lake,vec3(.79,.76,.69),smoothstep(54.,236.,dist)*.61);
    gl_FragColor=vec4(lake,1.);
  }`;

export function Horizon() {
  const layers = useMemo(() => [0, 1, 2].map(ridge), []);
  return (
    <>
      {layers.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial vertexColors fog={false} toneMapped={false} side={DoubleSide} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, LAKE_LEVEL_M, 0]}>
        <planeGeometry args={[490, 490]} />
        <shaderMaterial
          vertexShader={lakeVert}
          fragmentShader={lakeFrag}
          uniforms={{ sun: { value: SUN } }}
        />
      </mesh>
    </>
  );
}
