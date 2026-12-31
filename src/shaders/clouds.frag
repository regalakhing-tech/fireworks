varying vec3 direction;
uniform float clock;
uniform float altitude;
float hash(vec3 p) {
 p = fract(p * .1031);
 p += dot(p, p.yzx + 33.33);
 return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
 vec3 i = floor(p), f = fract(p);
 f = f*f*(3.-2.*f);
 vec3 u=vec3(1,0,0);
 return mix(
 mix(mix(hash(i),hash(i+u),f.x), mix(hash(i+u.yxz),hash(i+u.yxz+u),f.x),f.y),
 mix(mix(hash(i+u.yzx),hash(i+u.yzx+u),f.x),mix(hash(i+u.yzx+u.yxz),hash(i+1.),f.x),f.y),f.z);
}
void main(){
 vec3 ray=normalize(direction);
 float haze=pow(1.-abs(ray.y),4.);
 vec3 sky=mix(vec3(.00068,.0013,.012),vec3(.007,.022,.096),haze);
 float density=0.;
 vec3 origin=vec3(clock*.043,altitude*.105,clock*.017);
 for(int i=0;i<7;i++){
 vec3 p=origin+ray*(.5+float(i)*.43);
 float shape=1.-smoothstep(.21,1.48,abs(p.y-3.33));
 vec3 uv=p*vec3(1.32,3.14,1.32);
 float f=noise(uv)*.65+noise(uv*2.13)*.26+noise(uv*4.61)*.09;
 density+=(1.-density)*smoothstep(.43,.81,f)*shape*.62;
 }
 vec3 tint=mix(vec3(.019,.066,.19),vec3(.29,.38,.66),max(0.,ray.y*.5+.5));
 gl_FragColor=vec4(mix(sky,tint,density),smoothstep(5.,15.,altitude));
 #include <colorspace_fragment>
}