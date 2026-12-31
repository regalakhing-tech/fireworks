uniform sampler2D tex;
uniform float time;
varying vec3 N;
varying vec3 eye;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54531);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){float n=0.;float w=.49;for(int i=0;i<5;i++){n+=w*noise(p);w*=.52;p=mat2(1.72,-1.12,1.12,1.72)*p;}return n;}
void main(){
 vec3 n=normalize(N);
 float rim=1.-max(0.,dot(n,normalize(eye)));
 float si=sin(.96),co=cos(.96);
 vec3 p=vec3(n.x,co*n.y-si*n.z,si*n.y+co*n.z);
 vec2 uv=vec2(atan(p.x,p.z),asin(p.y))*(57.29578/32.)+.5;
 vec3 base=texture2D(tex,clamp(uv,.001,.999)).rgb;
 vec2 cloudUV=uv*10.+vec2(time*.036,0.);
 float cloud=smoothstep(.57,.85,fbm(cloudUV+fbm(cloudUV*2.4)));
 float edge=pow(rim,5.);
 vec3 color=base+.13*cloud*vec3(.56,.76,.97)+vec3(.02,.27,.8)*edge+pow(rim,16.)*vec3(.66,.95,1.);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}