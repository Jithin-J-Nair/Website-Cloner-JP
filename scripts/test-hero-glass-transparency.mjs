#!/usr/bin/env node
/** Exercise the real glass fragment against two backgrounds in WebGL. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';

const source = fs.readFileSync('src/components/home/HeroGlassShaders.ts', 'utf8');
const fragment = source.match(/export const heroGlassFragment = `([\s\S]*?)`;/)?.[1];
assert.ok(fragment, 'glass shader must exist');
const scene = fs.readFileSync('src/components/home/NativeHeroScene.ts', 'utf8');
assert.match(scene, /transparent:\s*true,\s*depthWrite:\s*false/, 'bodies must use sorted transparent blending without occluding other cubes');
const browser = await launchMotionBrowser();
try {
  const page = await browser.newPage();
  const pixels = await page.evaluate(fragmentSource => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 4;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) throw new Error('WebGL unavailable');
    const compile = (type, src) => {
      const shader = gl.createShader(type); gl.shaderSource(shader, src); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const vertex = `attribute vec2 position; varying vec3 vLocalPosition; varying vec3 vLocalNormal;
      void main(){vLocalPosition=vec3(0.,0.,0.8);vLocalNormal=vec3(0.,0.,1.);gl_Position=vec4(position,0.,1.);}`;
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, 'precision highp float;\n' + fragmentSource));
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position'); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(gl.getUniformLocation(program, 'modelMatrix'), false, new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));
    gl.uniform3f(gl.getUniformLocation(program, 'uLocalCamera'), 0, 0, 5);
    gl.uniform3f(gl.getUniformLocation(program, 'uAccent'), 0.1, 0.2, 0.9);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const render = (r, g, b) => {
      gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const pixel = new Uint8Array(4); gl.readPixels(2, 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return Array.from(pixel);
    };
    return { red: render(1, 0, 0), green: render(0, 1, 0) };
  }, fragment);
  assert.ok(pixels.red[0] > pixels.green[0] + 30, `red background must show through: ${JSON.stringify(pixels)}`);
  assert.ok(pixels.green[1] > pixels.red[1] + 30, `green background must show through: ${JSON.stringify(pixels)}`);
  console.log('PASS glass shader blends the actual background through cube faces');
} finally { await browser.close(); }
