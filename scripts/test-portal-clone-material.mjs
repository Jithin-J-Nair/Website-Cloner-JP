import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import * as THREE from 'three';

const dir = fs.mkdtempSync(path.join(process.cwd(), 'temp', 'portal-clone-test-'));
try {
  const source = fs.readFileSync('src/components/home/GoalReferenceCloneMaterial.ts', 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const file = path.join(dir, 'clone.mjs'); fs.writeFileSync(file, compiled);
  const { createGoalReferenceCloneMaterial } = await import(pathToFileURL(file));
  const primary = new THREE.MeshPhysicalMaterial();
  let originalCalled = 0;
  primary.onBeforeCompile = shader => { originalCalled++; shader.vertexShader += '\n// retained skinning'; };
  primary.customProgramCacheKey = () => 'primary-skinning';
  const texture = new THREE.Texture(), feedback = { value: texture }, visibility = { value: .5 };
  const clone = createGoalReferenceCloneMaterial(primary, feedback, visibility);
  assert.notEqual(clone, primary); assert.equal(primary.transparent, false); assert.equal(primary.depthTest, true);
  assert.equal(clone.transparent, true); assert.equal(clone.blending, THREE.CustomBlending);
  assert.equal(clone.blendSrc, THREE.OneFactor); assert.equal(clone.blendDst, THREE.OneFactor);
  assert.equal(clone.depthTest, false); assert.equal(clone.depthWrite, false);
  assert.match(clone.customProgramCacheKey(), /primary-skinning-goal-reference-clone/);
  const shader = { uniforms: {}, vertexShader: 'void main(){}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' };
  clone.onBeforeCompile(shader, {});
  assert.equal(originalCalled, 1); assert.match(shader.vertexShader, /retained skinning/);
  assert.equal(shader.uniforms.u_goalCloneFeedback, feedback); assert.equal(shader.uniforms.u_goalCloneVisibility, visibility);
  assert.match(shader.fragmentShader, /goalCloneColor/);
  clone.dispose(); primary.dispose(); texture.dispose();
  console.log('PASS clone materials preserve skinning, additive reflections, shared uniforms and primary material isolation');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
