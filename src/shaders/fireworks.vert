attribute vec4 launch;
attribute vec3 tint;
attribute vec3 origin;
uniform float clock;
uniform float duration;
uniform float scale;
uniform float pattern;
uniform float pixels;
varying vec3 vColor;
varying float strength;

void main(){
 float small=origin.z;
 float t=(clock-launch.w)/mix(duration,2.26,small);
 float age=t-launch.z*(.035+.39*max(t,0.));
 if(age<0.||t>=1.){
   gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;strength=0.;vColor=vec3(0.);return;
 }
 float reach=(1.-exp(-age*3.53))*launch.x;
 vec3 p=position*reach;
 p.y-=age*age*.42;
 if(pattern==1.)p=mix(p,floor(p*65.)/65.,.68);
 p=p*mix(1.,.316,small)+vec3(origin.xy,.116*small);
 vec4 mv=modelViewMatrix*vec4(scale*p,1.);
 gl_Position=projectionMatrix*mv;
 float head=1.-smoothstep(0.,.08,launch.z);
 float flash=1.-smoothstep(0.,.056,age);
 float alpha=1.-smoothstep(.46+launch.y*.27,1.,t);
 float sparkle=.62+.38*sin(launch.y*1481.+age*104.);
 strength=alpha*pow(1.-launch.z,1.06)*mix(.86,sparkle,smoothstep(.15,.52,t));
 gl_PointSize=clamp(pixels*(1.92+launch.y*1.99+flash*3.6+head*1.25)*(1.-launch.z*.47),1.,13.);
 vColor=mix(tint,vec3(1.,.91,.71),.21*head+flash*.67)*(1.24+flash*2.4+head*.92);
}