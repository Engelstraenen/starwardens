// Gemeinsame Schalter für Tag und Sturmnacht. Himmel, Boden, Bauten und Nachbearbeitung lesen dieselben Werte, kein Shader wird neu gebaut
import * as THREE from 'three';
/** an: 0 Tag, 1 Sturmnacht. blitz: Helligkeit eines Blitzes 0 bis 1. wind: Stärke, mit der Tücher schlagen */
export const NACHT = { an: { value: 0 }, blitz: { value: 0 }, wind: { value: .35 }, t: { value: 0 } };
/** Wo Wasser steht: Boden, Etagen und Spiegelbild benutzen dieselbe Funktion, damit alles aufeinander passt */
export const PFUETZE = `float pfuetze(sampler2D n,vec2 p){float a=texture2D(n,p*.017+.13).r*.6+texture2D(n,p*.061).r*.4;return smoothstep(.50,.60,a);}\n`;
