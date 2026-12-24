import{A as $,B as G,C as V,E as R,F as g,H as ve,I as ge,J as xe,P as be,W as Te,Y as Me,aa as Se,b as ie,d as oe,ea as we,f as H,fa as s,g as se,h as ne,i as le,j as z,k as ue,l as ce,m as me,o as P,q as Y,r as he,s as f,t as fe,u as pe,v as B,w as S,x as y,y as de,z as F}from"./chunk-KJVVYHJX.js";import{a as ae}from"./chunk-7JYXVPSD.js";var L={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};var p=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},ke=new ve(-1,1,1,-1,0,1),J=class extends G{constructor(){super(),this.setAttribute("position",new $([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new $([0,2,0,0,2,0],2))}},Ae=new J,w=class{constructor(e){this._mesh=new V(Ae,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,ke)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var I=class extends p{constructor(e,r){super(),this.textureID=r!==void 0?r:"tDiffuse",e instanceof g?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=R.clone(e.uniforms),this.material=new g({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new w(this.material)}render(e,r,t){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=t.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(r),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}};var D=class extends p{constructor(e,r){super(),this.scene=e,this.camera=r,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,r,t){let o=e.getContext(),i=e.state;i.buffers.color.setMask(!1),i.buffers.depth.setMask(!1),i.buffers.color.setLocked(!0),i.buffers.depth.setLocked(!0);let n,l;this.inverse?(n=0,l=1):(n=1,l=0),i.buffers.stencil.setTest(!0),i.buffers.stencil.setOp(o.REPLACE,o.REPLACE,o.REPLACE),i.buffers.stencil.setFunc(o.ALWAYS,n,4294967295),i.buffers.stencil.setClear(l),i.buffers.stencil.setLocked(!0),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(r),this.clear&&e.clear(),e.render(this.scene,this.camera),i.buffers.color.setLocked(!1),i.buffers.depth.setLocked(!1),i.buffers.color.setMask(!0),i.buffers.depth.setMask(!0),i.buffers.stencil.setLocked(!1),i.buffers.stencil.setFunc(o.EQUAL,1,4294967295),i.buffers.stencil.setOp(o.KEEP,o.KEEP,o.KEEP),i.buffers.stencil.setLocked(!0)}},W=class extends p{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var O=class{constructor(e,r){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),r===void 0){let t=e.getSize(new f);this._width=t.width,this._height=t.height,r=new B(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:P}),r.texture.name="EffectComposer.rt1"}else this._width=r.width,this._height=r.height;this.renderTarget1=r,this.renderTarget2=r.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new I(L),this.copyPass.material.blending=oe,this.clock=new we}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,r){this.passes.splice(r,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let r=this.passes.indexOf(e);r!==-1&&this.passes.splice(r,1)}isLastEnabledPass(e){for(let r=e+1;r<this.passes.length;r++)if(this.passes[r].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());let r=this.renderer.getRenderTarget(),t=!1;for(let o=0,i=this.passes.length;o<i;o++){let n=this.passes[o];if(n.enabled!==!1){if(n.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(o),n.render(this.renderer,this.writeBuffer,this.readBuffer,e,t),n.needsSwap){if(t){let l=this.renderer.getContext(),u=this.renderer.state.buffers.stencil;u.setFunc(l.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),u.setFunc(l.EQUAL,1,4294967295)}this.swapBuffers()}D!==void 0&&(n instanceof D?t=!0:n instanceof W&&(t=!1))}}this.renderer.setRenderTarget(r)}reset(e){if(e===void 0){let r=this.renderer.getSize(new f);this._pixelRatio=this.renderer.getPixelRatio(),this._width=r.width,this._height=r.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,r){this._width=e,this._height=r;let t=this._width*this._pixelRatio,o=this._height*this._pixelRatio;this.renderTarget1.setSize(t,o),this.renderTarget2.setSize(t,o);for(let i=0;i<this.passes.length;i++)this.passes[i].setSize(t,o)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};var j=class extends p{constructor(e,r,t=null,o=null,i=null){super(),this.scene=e,this.camera=r,this.overrideMaterial=t,this.clearColor=o,this.clearAlpha=i,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new y}render(e,r,t){let o=e.autoClear;e.autoClear=!1;let i,n;this.overrideMaterial!==null&&(n=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(i=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:t),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(i),this.overrideMaterial!==null&&(this.scene.overrideMaterial=n),e.autoClear=o}};var Ee={name:"LuminosityHighPassShader",shaderID:"luminosityHighPass",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new y(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};var U=class a extends p{constructor(e,r,t,o){super(),this.strength=r!==void 0?r:1,this.radius=t,this.threshold=o,this.resolution=e!==void 0?new f(e.x,e.y):new f(256,256),this.clearColor=new y(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let i=Math.round(this.resolution.x/2),n=Math.round(this.resolution.y/2);this.renderTargetBright=new B(i,n,{type:P}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let x=new B(i,n,{type:P});x.texture.name="UnrealBloomPass.h"+h,x.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(x);let T=new B(i,n,{type:P});T.texture.name="UnrealBloomPass.v"+h,T.texture.generateMipmaps=!1,this.renderTargetsVertical.push(T),i=Math.round(i/2),n=Math.round(n/2)}let l=Ee;this.highPassUniforms=R.clone(l.uniforms),this.highPassUniforms.luminosityThreshold.value=o,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new g({uniforms:this.highPassUniforms,vertexShader:l.vertexShader,fragmentShader:l.fragmentShader}),this.separableBlurMaterials=[];let u=[3,5,7,9,11];i=Math.round(this.resolution.x/2),n=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(u[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new f(1/i,1/n),i=Math.round(i/2),n=Math.round(n/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=r,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new S(1,1,1),new S(1,1,1),new S(1,1,1),new S(1,1,1),new S(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;let m=L;this.copyUniforms=R.clone(m.uniforms),this.blendMaterial=new g({uniforms:this.copyUniforms,vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,blending:H,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new y,this.oldClearAlpha=1,this.basic=new de,this.fsQuad=new w(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,r){let t=Math.round(e/2),o=Math.round(r/2);this.renderTargetBright.setSize(t,o);for(let i=0;i<this.nMips;i++)this.renderTargetsHorizontal[i].setSize(t,o),this.renderTargetsVertical[i].setSize(t,o),this.separableBlurMaterials[i].uniforms.invSize.value=new f(1/t,1/o),t=Math.round(t/2),o=Math.round(o/2)}render(e,r,t,o,i){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();let n=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),i&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=t.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=t.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let l=this.renderTargetBright;for(let u=0;u<this.nMips;u++)this.fsQuad.material=this.separableBlurMaterials[u],this.separableBlurMaterials[u].uniforms.colorTexture.value=l.texture,this.separableBlurMaterials[u].uniforms.direction.value=a.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[u]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[u].uniforms.colorTexture.value=this.renderTargetsHorizontal[u].texture,this.separableBlurMaterials[u].uniforms.direction.value=a.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[u]),e.clear(),this.fsQuad.render(e),l=this.renderTargetsVertical[u];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,i&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=n}getSeperableBlurMaterial(e){let r=[];for(let t=0;t<e;t++)r.push(.39894*Math.exp(-.5*t*t/(e*e))/e);return new g({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new f(.5,.5)},direction:{value:new f(.5,.5)},gaussianCoefficients:{value:r}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(e){return new g({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}};U.BlurDirectionX=new f(1,0);U.BlurDirectionY=new f(0,1);var Ce={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};var Q=class extends p{constructor(){super();let e=Ce;this.uniforms=R.clone(e.uniforms),this.material=new Me({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new w(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,r,t){this.uniforms.tDiffuse.value=t.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},fe.getTransfer(this._outputColorSpace)===he&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===se?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===ne?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===le?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===z?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===ue?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===ce&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(r),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}};var k=`
vec3 hash3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453123);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);vec3 u=f*f*(3.-2.*f);
return mix(mix(mix(dot(hash3(i),f),dot(hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(hash3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
mix(mix(dot(hash3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(hash3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p*=2.03;a*=.5;}return s;}`,A="varying vec3 vP,vN,vW;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}",Z="varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));}",q=new Map,ye=new Se;ye.setCrossOrigin("anonymous");function v(a,e=!0){let r=a+(e?"":"#lin"),t=q.get(r);if(t)return t.t;let o,i=new Promise(u=>{o=u}),n=new pe,l={t:n,p:i,ok:!1};return q.set(r,l),ye.load(ae("data/planet/"+a),u=>{n.image=u.image,n.needsUpdate=!0,l.ok=!0,o()},void 0,()=>{l.ok=!1,o()}),e&&(n.colorSpace=Y),n.anisotropy=8,n.wrapS=me,n}function Ct(){return Promise.all([...q.values()].map(a=>a.p)).then(()=>{})}var De=0,d=null,b=null,N=null,_=null,E=[0,0];function yt(a,e){if(d&&d.getContext().isContextLost()){try{d.dispose()}catch{}d=null,b=null,N=null,_=null,E=[0,0],De++}if(!d){try{d=new xe({antialias:!0,preserveDrawingBuffer:!0,powerPreference:"high-performance"})}catch{return null}d.setPixelRatio(1),d.outputColorSpace=Y,d.toneMapping=z,d.toneMappingExposure=1.05}return(E[0]!==a||E[1]!==e)&&(d.setSize(a,e,!1),E=[a,e],b&&(b.setSize(a,e),_.resolution.set(a,e))),d}function Rt(a,e,r){let t=d;return b||(b=new O(t),N=new j(a,e),_=new U(new f(E[0],E[1]),1,.5,.9),b.addPass(N),b.addPass(_),b.addPass(new Q),b.setSize(E[0],E[1])),N.scene=a,N.camera=e,_.strength=r[0],_.radius=r[1],_.threshold=r[2],b.render(),t.domElement}function Ne(a){let e=a>>>0||1;return()=>(e=e*1664525+1013904223>>>0,e/4294967296)}function _t(a){let e=2166136261;for(let r=0;r<a.length;r++)e^=a.charCodeAt(r),e=Math.imul(e,16777619);return e>>>0}var Pt=a=>(a=Math.max(0,Math.min(1,a)),a*a*(3-2*a)),Bt=a=>(a=Math.max(0,Math.min(1,a)),a<.5?4*a*a*a:1-Math.pow(-2*a+2,3)/2),Ut=(a,e,r)=>a+(e-a)*r,He=Math.PI/180;function kt(a,e={}){let r=new ge;a.add(r);let t=v("milkyway.jpg"),o=new g({side:ie,depthWrite:!1,uniforms:{map:{value:t},k:{value:e.milky??1}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform sampler2D map;uniform float k;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=pow(c,vec3(1.15))*1.9*k;gl_FragColor=vec4(c+vec3(.004,.005,.009),1.);}"}),i=new V(new Te(900,64,32),o);i.rotation.set(.6,e.rot??0,.3),r.add(i);let n=Ne(e.seed??7),l=e.stars??5e3,u=new Float32Array(l*3),c=new Float32Array(l*3),m=new Float32Array(l),h=new S;for(let C=0;C<l;C++){let M=n()*2-1,ee=n()*Math.PI*2,te=Math.sqrt(1-M*M);h.set(te*Math.cos(ee),M,te*Math.sin(ee)).multiplyScalar(800),u.set([h.x,h.y,h.z],C*3);let re=n(),Pe=re<.12?[1,.78,.58]:re<.3?[.72,.82,1]:[1,1,1],Be=Math.pow(n(),5)*1.8+.12;c.set(Pe.map(Ue=>Ue*Be),C*3),m[C]=n()<.012?3:1+n()*1.1}let x=new G;x.setAttribute("position",new F(u,3)),x.setAttribute("color",new F(c,3)),x.setAttribute("sz",new F(m,1));let T=new be(x,new g({transparent:!0,depthWrite:!1,blending:H,vertexColors:!0,uniforms:{px:{value:1}},vertexShader:"attribute float sz;uniform float px;varying vec3 c;void main(){c=color;gl_PointSize=sz*1.5*px;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec3 c;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,r);gl_FragColor=vec4(c*a*a*1.4,a);}"}));return T.frustumCulled=!1,r.add(T),r.userData.pts=T,r}function At(a,e){a.traverse(r=>{let t=r.material?.uniforms;t?.px&&(t.px.value=Math.max(.7,e/1280))})}function Dt(a,e,r,t){let o=Math.tan(r*He/2);return a/(e*o*Math.min(1,t))}function ze(a){let e=new Set([...q.values()].map(r=>r.t));a.traverse(r=>{let t=r.userData?.extra;t&&t!==a&&(t.userData.rt?.dispose(),ze(t))}),a.traverse(r=>{let t=r;t.geometry?.dispose?.();let o=t.material;if(o)for(let i of Array.isArray(o)?o:[o]){for(let n of Object.values(i)){let l=n?.value;l&&l.isTexture&&!e.has(l)&&l.dispose()}i.dispose()}}),a.clear()}var X={sun:{id:"sun",name:"Matahari",map:"sun.jpg",km:696340,kind:"star",tilt:7.25,spin:.02,desc:"BINTANG"},mercury:{id:"mercury",name:"Merkurius",map:"mercury.jpg",km:2440,kind:"rock",tilt:.03,spin:.05,bump:1.1,order:1,gamma:1.05},venus:{id:"venus",name:"Venus",map:"venus-atmosphere.jpg",km:6052,kind:"rock",tilt:177,spin:.02,atm:[1,.85,.55,.7],order:2,gamma:1.1},earth:{id:"earth",name:"Bumi",map:"earth-day.jpg",km:6371,kind:"rock",tilt:23.4,spin:.06,atm:[.3,.55,1,1],order:3},moon:{id:"moon",name:"Bulan",map:"moon.jpg",km:1737,kind:"moon",tilt:6.7,spin:.03,bump:1.4,desc:"SATELIT ALAMI BUMI"},mars:{id:"mars",name:"Mars",map:"mars.jpg",km:3390,kind:"rock",tilt:25.2,spin:.05,bump:.9,atm:[1,.55,.35,.35],order:4},jupiter:{id:"jupiter",name:"Jupiter",map:"jupiter.jpg",km:69911,kind:"gas",tilt:3.1,spin:.07,oblate:.935,atm:[.9,.8,.65,.25],order:5},saturn:{id:"saturn",name:"Saturnus",map:"saturn.jpg",km:58232,kind:"gas",tilt:26.7,spin:.07,oblate:.9,atm:[.95,.85,.6,.2],order:6,ring:{a:1.24,b:2.27,tex:"saturn-ring.png",k:1}},uranus:{id:"uranus",name:"Uranus",map:"uranus.jpg",km:25362,kind:"ice",tilt:97.8,spin:.05,atm:[.55,.9,1,.55],order:7,ring:{a:1.64,b:2,k:.13,col:[.7,.74,.78]}},neptune:{id:"neptune",name:"Neptunus",map:"neptune.jpg",km:24622,kind:"ice",tilt:28.3,spin:.05,atm:[.35,.55,1,.6],order:8},pluto:{id:"pluto",name:"Pluto",map:"eris.jpg",km:1188,kind:"dwarf",tilt:122,spin:.03,bump:1,desc:"PLANET KERDIL"},ceres:{id:"ceres",name:"Ceres",map:"ceres.jpg",km:473,kind:"dwarf",tilt:4,spin:.04,bump:1.2,desc:"PLANET KERDIL"}},zt=["mercury","venus","earth","mars","jupiter","saturn","uranus","neptune"],Fe=k+`uniform sampler2D map,rtex;uniform vec3 sun,rc,rn;uniform float gas,bump,gam,bright,amb,R,ra,rb,rk,hasR,pluto;varying vec3 vP,vN,vW;varying vec2 vUv;
float lum(vec2 u){return dot(texture2D(map,u).rgb,vec3(.3,.59,.11));}
void main(){vec3 n=normalize(vN);vec3 c=pow(texture2D(map,vUv).rgb,vec3(gam))*bright;
 if(pluto>.5){vec3 p=normalize(vP);float h=smoothstep(.62,.5,length((p.xy-vec2(.25,-.05))*vec2(1.,1.25)))*step(0.,p.z);c=mix(c*vec3(.95,.78,.62),vec3(.96,.92,.86),h*.85);}
 vec3 N=n;
 if(bump>0.){vec3 T=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-4,0.,0.));vec3 B=cross(n,T);float d=1./2048.;float h0=lum(vUv),hx=lum(vUv+vec2(d,0.)),hy=lum(vUv+vec2(0.,d));
  N=normalize(n-(T*(hx-h0)+B*(hy-h0))*bump*9.);}
 vec3 V=normalize(cameraPosition-vW);float mu=max(dot(V,n),0.);float nd=dot(N,sun);float ndg=dot(n,sun);
 float lit;
 if(gas>.5){lit=smoothstep(-.06,.55,ndg)*(.55+.45*pow(mu,.3));}
 else{lit=max(nd,0.);lit=pow(lit,.85)*smoothstep(-.02,.12,ndg);}
 // bayangan cincin di permukaan
 float sh=1.;if(hasR>.5){float dn=dot(sun,rn);if(abs(dn)>1e-3){float tt=dot(rc-vW,rn)/dn;if(tt>0.){vec3 hp=vW+sun*tt;float r=length(hp-rc)/R;if(r>ra&&r<rb){float u=(r-ra)/(rb-ra);sh=1.-texture2D(rtex,vec2(u,.5)).a*rk*.8;}}}}
 vec3 col=c*(lit*sh*1.02+amb);
 gl_FragColor=vec4(col,1.);}`;function Ft(a,e,r={}){let t=X[a]??X.mars;if(a==="earth")return Ve(e);if(t.kind==="star")return Le();let o=new s.Group;o.rotation.z=(t.tilt>90?180-t.tilt:t.tilt)*Math.PI/180*(t.tilt>90?-1:1);let i=v(a==="venus"&&r.surface?"venus-surface.jpg":t.map),n=t.ring?.tex?v(t.ring.tex):Re(),l={map:{value:i},sun:{value:e},gas:{value:t.kind==="gas"||t.kind==="ice"?1:0},bump:{value:t.bump??0},gam:{value:t.gamma??1},bright:{value:t.bright??1},amb:{value:r.amb??.006},rtex:{value:n},rc:{value:new s.Vector3},rn:{value:new s.Vector3(0,1,0)},R:{value:1},ra:{value:t.ring?.a??0},rb:{value:t.ring?.b??0},rk:{value:t.ring?.k??0},hasR:{value:t.ring?1:0},pluto:{value:a==="pluto"?1:0}},u=new s.ShaderMaterial({uniforms:l,vertexShader:A,fragmentShader:Fe}),c=new s.Mesh(new s.SphereGeometry(1,160,96),u);t.oblate&&(c.scale.y=t.oblate),o.add(c),t.atm&&o.add(..._e(e,t.atm,t.kind==="gas"||t.kind==="ice"?1.025:1.045));let m=null;return t.ring&&(m=Ge(t,e),o.add(m)),o.userData={spin:c,def:t,ring:m,upd:h=>{c.rotation.y=h*t.spin,o.updateMatrixWorld(!0),o.getWorldPosition(l.rc.value),l.rn.value.set(0,1,0).applyQuaternion(o.getWorldQuaternion(new s.Quaternion)).normalize(),l.R.value=o.getWorldScale(new s.Vector3).x,m&&m.material.uniforms.inv.value.copy(o.matrixWorld).invert()}},o}var K=null;function Re(){return K||(K=new s.DataTexture(new Uint8Array([0,0,0,0]),1,1),K.needsUpdate=!0),K}function _e(a,e,r=1.045){let t=new s.Vector3(e[0],e[1],e[2]),o=new s.Mesh(new s.SphereGeometry(r,96,48),new s.ShaderMaterial({transparent:!0,depthWrite:!1,side:s.BackSide,blending:s.AdditiveBlending,uniforms:{sun:{value:a},col:{value:t},k:{value:e[3]},th:{value:(r-1)*6.5}},vertexShader:A,fragmentShader:`uniform vec3 sun,col;uniform float k,th;varying vec3 vN,vW;void main(){vec3 V=normalize(cameraPosition-vW);float rim=-dot(V,vN);float a=pow(smoothstep(0.,th,rim),3.);
    float l=dot(vN,sun);float lit=smoothstep(-.35,.4,l);float fw=pow(max(dot(-V,sun),0.),6.);vec3 c=mix(col,vec3(1.,.55,.3),smoothstep(.15,-.25,l)*.7)*(lit+fw*2.5);gl_FragColor=vec4(c*a*.9*k,1.);}`})),i=new s.Mesh(new s.SphereGeometry(1.012,96,48),new s.ShaderMaterial({transparent:!0,depthWrite:!1,blending:s.AdditiveBlending,uniforms:{sun:{value:a},col:{value:t},k:{value:e[3]}},vertexShader:A,fragmentShader:"uniform vec3 sun,col;uniform float k;varying vec3 vN,vW;void main(){vec3 V=normalize(cameraPosition-vW);float f=pow(1.-max(dot(V,vN),0.),3.5);float l=smoothstep(-.25,.5,dot(vN,sun));gl_FragColor=vec4(col*f*l*.85*k,1.);}"}));return[o,i]}function Ge(a,e){let r=a.ring,t=new s.RingGeometry(r.a,r.b,256,1),o=t.attributes.position,i=t.attributes.uv,n=new s.Vector3;for(let c=0;c<o.count;c++)n.fromBufferAttribute(o,c),i.setXY(c,(n.length()-r.a)/(r.b-r.a),.5);let l=new s.ShaderMaterial({transparent:!0,side:s.DoubleSide,depthWrite:!1,uniforms:{sun:{value:e},inv:{value:new s.Matrix4},map:{value:r.tex?v(r.tex):Re()},has:{value:r.tex?1:0},k:{value:r.k},col:{value:new s.Vector3(...r.col??[1,1,1])},ob:{value:a.oblate??1}},vertexShader:"varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",fragmentShader:k+`uniform vec3 sun,col;uniform mat4 inv;uniform sampler2D map;uniform float has,k,ob;varying vec2 vUv;varying vec3 vW;
    void main(){float r=vUv.x;vec4 tx=has>.5?texture2D(map,vec2(r,.5)):vec4(col,(.45+.55*(noise(vec3(r*80.,0.,0.))*.5+.5))*smoothstep(0.,.08,r)*smoothstep(1.,.85,r)*(1.-step(.3,r)*step(r,.4)*.8));
     vec3 o=(inv*vec4(vW,1.)).xyz;vec3 dd=normalize((inv*vec4(sun,0.)).xyz);o.y/=ob;dd.y/=ob;dd=normalize(dd);float bq=dot(o,dd);float cq=dot(o,o)-1.;float h=bq*bq-cq;
     float sh=(h>0.&&-bq>0.)?.06:1.;vec3 c=tx.rgb*(.42+.58*abs(dd.y))*sh;gl_FragColor=vec4(c*1.05,tx.a*k*.95);}`}),u=new s.Mesh(t,l);return u.rotation.x=-Math.PI/2,u}function Ve(a){let e=new s.Group;e.rotation.z=0;let r=new s.Group;e.add(r);let t=new s.ShaderMaterial({uniforms:{day:{value:v("earth-day.jpg")},night:{value:v("earth-night.jpg")},spec:{value:v("earth-spec.jpg",!1)},nrm:{value:v("earth-normal.jpg",!1)},cl:{value:v("earth-clouds.jpg",!1)},sun:{value:a},cro:{value:0},lights:{value:1}},vertexShader:`varying vec2 vUv;varying vec3 vN,vW,vT,vB;
    void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vT=normalize(mat3(modelMatrix)*vec3(-position.z,0.,position.x));vB=cross(vN,vT);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform sampler2D day,night,spec,nrm,cl;uniform vec3 sun;uniform float cro,lights;varying vec2 vUv;varying vec3 vN,vW,vT,vB;
    void main(){vec3 tn=texture2D(nrm,vUv).xyz*2.-1.;vec3 n=normalize(vN);vec3 N=normalize(n+(tn.x*vT+tn.y*vB)*.35);
    vec3 V=normalize(cameraPosition-vW);float nd=dot(N,sun);float ndG=dot(n,sun);
    vec3 d=pow(texture2D(day,vUv).rgb,vec3(1.08))*1.04;float lit=smoothstep(-.12,.35,nd);
    float tw=smoothstep(-.2,0.,ndG)*(1.-smoothstep(0.,.32,ndG));vec3 col=d*lit*vec3(1.,.97,.93)*.95;col=mix(col,col*vec3(1.25,.62,.38),tw*.75);
    float cs=texture2D(cl,vUv+vec2(cro-.0015,.0006)).r;col*=1.-cs*.42*lit;
    float s=texture2D(spec,vUv).r;vec3 H=normalize(sun+V);float hn=max(dot(n,H),0.);float sp=(pow(hn,900.)*.32+pow(hn,140.)*.035)*s;
    float fr=pow(1.-max(dot(V,n),0.),5.);col+=vec3(1.,.88,.7)*sp*smoothstep(0.,.1,ndG)+vec3(.25,.45,.8)*s*fr*lit*.3;
    vec3 nl=texture2D(night,vUv).rgb;col+=nl*vec3(1.,.78,.45)*1.6*lights*(1.-smoothstep(-.18,.06,ndG))*(1.-cs*.6);
    gl_FragColor=vec4(col,1.);}`}),o=new s.Mesh(new s.SphereGeometry(1,192,112),t);r.add(o);let i=new s.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{cl:{value:v("earth-clouds.jpg",!1)},sun:{value:a}},vertexShader:A,fragmentShader:k+`uniform sampler2D cl;uniform vec3 sun;varying vec3 vP,vN,vW;varying vec2 vUv;
    void main(){vec3 q=normalize(vP);float a0=texture2D(cl,vUv).r;float dn=fbm(q*140.)*.5+.5;float d2=noise(q*520.)*.5+.5;float a=smoothstep(.08,.85,a0*(.72+dn*.5+d2*.12)-(1.-a0)*.08);float nd=dot(normalize(vN),sun);
    float lit=smoothstep(-.1,.3,nd);float tw=smoothstep(-.15,0.,nd)*(1.-smoothstep(0.,.3,nd));vec3 c=mix(vec3(1.),vec3(1.,.62,.42),tw)*lit*1.02;
    gl_FragColor=vec4(c*.95,a*.92*smoothstep(-.25,.05,nd));}`}),n=new s.Mesh(new s.SphereGeometry(1.006,192,112),i);return r.add(n),e.add(..._e(a,[.3,.55,1,1],1.06)),e.userData={spin:r,clouds:n,mat:t,def:X.earth,upd:l=>{n.rotation.y=l*.006}},e}function Gt(a,e){let r=(a+180)/360*Math.PI*2;return[e*Math.PI/180,Math.atan2(Math.cos(r),Math.sin(r))]}var Vt={indonesia:[118,-3],jawa:[110,-7],sumatra:[101,0],kalimantan:[114,0],sulawesi:[121,-2],papua:[137,-4],bali:[115,-8],asia:[100,28],"asia-tenggara":[110,5],china:[105,33],jepang:[138,36],india:[79,21],arab:[46,24],eropa:[15,50],afrika:[20,4],mesir:[30,27],"amerika-utara":[-100,40],amerika:[-98,38],"amerika-selatan":[-60,-15],brasil:[-52,-10],australia:[134,-25],pasifik:[-155,5],atlantik:[-35,20],hindia:[78,-18],antartika:[30,-82],arktik:[10,82],rusia:[95,60],himalaya:[86,29],sahara:[10,23],amazon:[-62,-4]};function Le(a=1){let e=new s.Group,r=new s.ShaderMaterial({uniforms:{t:{value:0},map:{value:v("sun.jpg")}},vertexShader:A,fragmentShader:k+`uniform float t;uniform sampler2D map;varying vec3 vP,vN,vW;varying vec2 vUv;
    void main(){vec3 p=normalize(vP);float g=fbm(p*6.+vec3(t*.05));float c=fbm(p*60.+g*3.+t*.12);
    vec2 uv=vUv+vec2(g,c)*.006;vec3 tx=texture2D(map,uv).rgb;float lv=dot(tx,vec3(.35,.5,.15));
    float sf=fbm(p*5.+11.)*.5+.5;float spots=smoothstep(.69,.71,sf);float pen=smoothstep(.65,.69,sf);
    vec3 V=normalize(cameraPosition-vW);float mu=max(dot(V,vN),0.);float limb=pow(mu,.42);
    float gr=noise(p*260.+t*.3)*.5+.5;float v=clamp(lv*1.15+c*.3+(gr-.5)*.28,0.,1.3);vec3 col=mix(vec3(.82,.2,.02),vec3(1.,.72,.3),smoothstep(.2,1.,v))*(.7+.45*v);
    col*=limb*mix(1.,.55,pen)*mix(1.,.12,spots);col=mix(col,vec3(1.,.5,.12)*.9,pow(1.-mu,2.)*.45);gl_FragColor=vec4(col*.95,1.);}`}),t=new s.Mesh(new s.SphereGeometry(a,160,96),r);e.add(t);let o=new s.Mesh(new s.PlaneGeometry(a*7,a*7),new s.ShaderMaterial({transparent:!0,depthWrite:!1,blending:s.AdditiveBlending,uniforms:{t:{value:0},k:{value:1}},vertexShader:Z,fragmentShader:k+`uniform float t,k;varying vec2 vUv;void main(){vec2 q=(vUv-.5)*7.;float r=length(q);float an=atan(q.y,q.x);
    float ray=fbm(vec3(cos(an)*3.,sin(an)*3.,r*.6-t*.1))*.5+.5;float edge=smoothstep(.985,1.01,r);float prom=smoothstep(.62,.8,fbm(vec3(cos(an)*6.,sin(an)*6.,r*3.+1.+t*.05))*.5+.5)*exp(-(r-1.)*18.)*edge;
    float f=exp(-(r-1.)*3.2)*edge*(.25+ray*.75)*.6+prom*1.4;gl_FragColor=vec4(vec3(1.,.55,.22)*f*k,1.);}`}));return e.add(o),e.userData={spin:t,def:X.sun,cor:o,upd:i=>{r.uniforms.t.value=i,o.material.uniforms.t.value=i,t.rotation.y=i*.02}},e}function Lt(a=6,e=[1,.9,.75]){return new s.Mesh(new s.PlaneGeometry(a,a),new s.ShaderMaterial({transparent:!0,depthWrite:!1,blending:s.AdditiveBlending,uniforms:{col:{value:new s.Vector3(...e)}},vertexShader:Z,fragmentShader:`uniform vec3 col;varying vec2 vUv;void main(){vec2 q=vUv-.5;float r=length(q)*2.;float core=smoothstep(.13,.1,r);float g=exp(-r*7.)*1.2+exp(-r*2.2)*.25;
    float st=(exp(-abs(q.y)*90.)*exp(-abs(q.x)*3.)+exp(-abs(q.x)*90.)*exp(-abs(q.y)*3.))*.35;gl_FragColor=vec4(col*(core*3.+g+st)*smoothstep(1.,.72,r),1.);}`}))}function Ie(){let a=document.createElement("canvas");a.width=256,a.height=512;let e=a.getContext("2d");e.fillStyle="#0b1a3a",e.fillRect(0,0,256,512);for(let t=0;t<16;t++)for(let o=0;o<6;o++){let i=30+(o*7+t*13)%11*2.5;e.fillStyle=`rgb(${i*.4},${i*.7},${i*1.9})`,e.fillRect(o*42+3,t*32+3,38,28)}e.strokeStyle="#c8a050",e.lineWidth=2,e.strokeRect(1,1,254,510);let r=new s.CanvasTexture(a);return r.colorSpace=s.SRGBColorSpace,r}function We(){let a=document.createElement("canvas");a.width=256,a.height=256;let e=a.getContext("2d");e.fillStyle="#d9b45a",e.fillRect(0,0,256,256);let r=3,t=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<300;i++){e.fillStyle=`rgba(${t()<.5?"255,240,190":"120,80,20"},${t()*.35})`,e.beginPath();let n=t()*256,l=t()*256;e.moveTo(n,l),e.lineTo(n+t()*40-20,l+t()*40-20),e.lineTo(n+t()*40-20,l+t()*40-20),e.fill()}let o=new s.CanvasTexture(a);return o.colorSpace=s.SRGBColorSpace,o}function It(){let a=new s.Group,e=new s.MeshStandardMaterial({color:15263456,roughness:.45,metalness:.2}),r=new s.MeshStandardMaterial({map:We(),roughness:.25,metalness:.85}),t=new s.MeshStandardMaterial({color:10132122,roughness:.5,metalness:.6}),o=new s.MeshStandardMaterial({map:Ie(),roughness:.32,metalness:.35}),i=(u,c,m,h=0,x=0,T=0,C=Math.PI/2)=>{let M=new s.Mesh(new s.CylinderGeometry(u,u,c,48,1),m);return M.position.set(h,x,T),M.rotation.z=C,a.add(M),M};i(.17,1.3,e),i(.15,.7,r,0,0,-.55,0).rotation.x=Math.PI/2,i(.16,.8,e,-1),i(.13,.5,r,.95);let n=new s.Mesh(new s.BoxGeometry(5.2,.07,.07),t);n.position.set(0,.32,0),a.add(n);for(let u of[-2.3,-1.6,1.6,2.3])for(let c of[-1,1]){let m=new s.Mesh(new s.BoxGeometry(.5,.012,1.7),o);m.position.set(u,.32,c*.95),m.rotation.z=-.75,a.add(m)}let l=new s.Mesh(new s.BoxGeometry(.6,.01,.35),e);return l.position.set(.2,-.32,.2),a.add(l),a}export{k as a,A as b,Z as c,v as d,Ct as e,De as f,yt as g,Rt as h,Ne as i,_t as j,Pt as k,Bt as l,Ut as m,He as n,kt as o,At as p,Dt as q,ze as r,X as s,zt as t,Ft as u,_e as v,Ve as w,Gt as x,Vt as y,Le as z,Lt as A,Ie as B,It as C};
