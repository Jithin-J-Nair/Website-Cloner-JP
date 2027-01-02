import * as THREE from "three";

/** Give a downstream clone its own material without changing the primary rig.
 * The reference renders clones additively using reflected tunnel light rather
 * than the main astronaut's opaque white PBR suit. Preserve the rig's existing
 * skinning shader hook, then replace only the final clone color. */
export function createGoalReferenceCloneMaterial(
  source: THREE.Material,
  feedback: { value: THREE.Texture | null },
  visibility: { value: number },
): THREE.Material {
  const material = source.clone();
  const compile = source.onBeforeCompile;
  const programKey = source.customProgramCacheKey();
  material.transparent = true;
  material.blending = THREE.CustomBlending;
  material.blendEquation = THREE.AddEquation;
  material.blendSrc = THREE.OneFactor;
  material.blendDst = THREE.OneFactor;
  material.depthTest = false;
  material.depthWrite = false;
  material.side = THREE.DoubleSide;
  material.onBeforeCompile = function(shader, renderer) {
    compile.call(this, shader, renderer);
    shader.uniforms.u_goalCloneFeedback = feedback;
    shader.uniforms.u_goalCloneVisibility = visibility;
    shader.fragmentShader = "uniform sampler2D u_goalCloneFeedback;uniform float u_goalCloneVisibility;\n" + shader.fragmentShader;
    const end = shader.fragmentShader.lastIndexOf("}");
    shader.fragmentShader = shader.fragmentShader.slice(0, end) + `
      vec3 goalNormal = normalize(transformDirectionByInverseViewMatrix(normal, viewMatrix));
      vec3 goalReflection = normalize(transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition), normal), viewMatrix));
      vec2 goalDiffUv = vec2(atan(goalNormal.z,goalNormal.x)*0.159154943+0.5, asin(clamp(goalNormal.y,-1.0,1.0))*0.318309886+0.5)*0.25;
      vec2 goalSpecUv = vec2(atan(goalReflection.z,goalReflection.x)*0.159154943+0.5, asin(clamp(goalReflection.y,-1.0,1.0))*0.318309886+0.5)*0.25;
      vec3 goalDiffuse = texture2D(u_goalCloneFeedback,goalDiffUv).rgb;
      vec3 goalSpecular = texture2D(u_goalCloneFeedback,goalSpecUv).rgb;
      float goalFresnel = pow(1.0-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.0,1.0),5.0);
      vec3 goalCloneColor = (goalDiffuse*goalDiffuse*3.5+goalSpecular*1.4)*u_goalCloneVisibility*(0.5+goalFresnel*0.9)*0.35;
      gl_FragColor = vec4(goalCloneColor, max(goalCloneColor.r,max(goalCloneColor.g,goalCloneColor.b))*u_goalCloneVisibility);
    ` + shader.fragmentShader.slice(end);
  };
  material.customProgramCacheKey = () => `${programKey}-goal-reference-clone-v1`;
  material.needsUpdate = true;
  return material;
}
