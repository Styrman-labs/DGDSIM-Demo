import { BackSide, Vector3 } from 'three';

export const FOG_COLOR = '#eedcc6';
export const SUN = new Vector3(1, 0.335, -0.37).normalize();

// Directional sky, evaluated in display space. Cloud parallax comes from
// projecting rays onto two horizontal layers rather than a scrolling map.
const vertex = /* glsl */ `
  varying vec3 ray;
  void main() {
    ray = position;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
    gl_Position.z = gl_Position.w;
  }
`;
export const noiseGLSL = /* glsl */ `
  float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise2(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p) {
    float a=0.;
    float s=.51;
    for(int i=0;i<5;i++){
      a+=s*noise2(p);
      p=mat2(1.7,-1.2,1.2,1.7)*p+5.;
      s*=.5;
    }
    return a;
  }
`;
const fragment = /* glsl */ `
  varying vec3 ray;
  uniform vec3 sun;
  ${noiseGLSL}
  void main() {
    vec3 d=normalize(ray);
    float h=max(d.y,0.);
    float r=distance(d,sun);
    float warm=exp(-2.2*r);
    vec3 horizon=mix(vec3(.86,.82,.8),vec3(1.,.72,.46),warm);
    vec3 sky=mix(horizon,vec3(.235,.52,.71),smoothstep(.0,.46,h));
    sky=mix(sky,vec3(.067,.214,.42),smoothstep(.43,1.,h));
    vec2 st=d.xz/(h+.028);
    float n=fbm(st*vec2(1.4,.65)+7.);
    float w=fbm(vec2(st.x*2.7,st.y*.82)+n*.7);
    float density=n*.64+w*.36;
    float mask=smoothstep(.485,.62,density)*smoothstep(.03,.22,h);
    float rim=smoothstep(.46,.51,density)*(1.-smoothstep(.51,.61,density));
    vec3 cloud=mix(vec3(1.,.89,.78),vec3(.67,.66,.72),smoothstep(.42,.74,n));
    cloud+=vec3(.26,.12,.02)*warm;
    sky=mix(sky,cloud,mask*.94);
    sky+=vec3(.16,.095,.044)*rim*smoothstep(.06,.3,h);
    sky+=vec3(1.,.73,.54)*pow(1.-smoothstep(0.,.26,h),4.)*.055;
    sky+=vec3(1.,.55,.14)*(.37*exp(-5.*r)+.26*exp(-19.*r));
    sky+=vec3(.8,.72,.44)*exp(-45.*r);
    sky=mix(sky,vec3(1.,1.,.91),1.-smoothstep(.023,.026,r));
    gl_FragColor=vec4(sky,1.);
  }
`;

export default function Sky() {
  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <sphereGeometry args={[20, 32, 16]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={{ sun: { value: SUN } }}
        side={BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
