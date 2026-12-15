import * as T from 'three'

// Continuous source transform of the 33³ Resava trailer LUT. Its input
// is display RGB *after* tone mapping, not linear HDR or the UI canvas.
export const resavaGLSL=`
 vec3 resavaLook(vec3 c) {
   float y=dot(c,vec3(.2126,.7152,.0722));
   float q=y*(1.-y);
   float n=y+.85*q*(y-.44);
   vec3 split=clamp(vec3(1.-y*2.5,(y-.42)*2.,(c.b-c.r)*7.),0.,1.);
   split*=vec3(min(1.,y*9.),(1.-y)*3.7,clamp((y-.36)*4.,0.,1.));
   vec3 tone=mat3(-.012,.017,.047, .046,.002,-.031, -.043,.018,.064)*split;
   return clamp(n+(c-y)*(1.115+.64*q)+tone,0.,1.);
 }
`

// The direct renderer (economy profile, rooms, no float targets) doesn't
// have a compositing pass. Keep it that way. Three's built-in custom tone
// mapper returns linear values. Use a cheap gamma-2 proxy for this path.
// Shader chunks are private to the Three bundle in the standalone game.
const key='tonemapping_pars_fragment'
const original='vec3 CustomToneMapping( vec3 color ) { return color; }'
const supported=T.ShaderChunk[key].includes(original)
if(supported)T.ShaderChunk[key]=T.ShaderChunk[key].replace(original,resavaGLSL+`
 vec3 CustomToneMapping(vec3 color) {
   vec3 display=resavaLook(sqrt(ACESFilmicToneMapping(color)));
   return display*display;
 }`)
export function directTone(enabled){
 return enabled&&supported?T.CustomToneMapping:T.ACESFilmicToneMapping
}
