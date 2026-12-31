varying vec3 vColor;
varying float strength;
uniform float pattern;
void main(){
 float d=length(gl_PointCoord-.5)*2.;
 float v=pattern==1.?1.:max(0.,1.-d*d);
 gl_FragColor=vec4(vColor,strength*v*v);
}