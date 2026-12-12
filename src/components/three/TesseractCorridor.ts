import * as THREE from "three";
import { Tesseract } from "./Tesseract";
import { goalBlackTravelOffset } from "@/components/home/GoalReferenceWorlds";

const CELL_COUNT = 16;
const SPACING = 6;
const RADIUS = 3.6;
const TUNNEL_LENGTH = CELL_COUNT * SPACING;
const PINK_CELL_LIMIT = 3;

type Cell = {
  anchor: THREE.Group;
  body: Tesseract;
  core: Tesseract;
  index: number;
};

/** Additive hypercube corridor for the captured black tunnel (Addendum D3/D4). */
export class TesseractCorridor {
  readonly group = new THREE.Group();
  private readonly cells: Cell[] = [];
  private readonly darkEdge: THREE.MeshStandardMaterial;
  private readonly darkNode: THREE.MeshStandardMaterial;
  private readonly coreEdge: THREE.MeshStandardMaterial;
  private readonly pinkEdge: THREE.MeshStandardMaterial;
  private readonly pinkNode: THREE.MeshStandardMaterial;
  private readonly _camLocal = new THREE.Vector3();
  private readonly _scratch = new THREE.Vector3();
  private readonly allowTransmission: boolean;

  constructor(isMobile = false) {
    this.group.name = "TesseractCorridor";
    this.allowTransmission = !isMobile;

    this.darkEdge = new THREE.MeshStandardMaterial({
      color: 0x0b0e12,
      metalness: 1,
      roughness: 0.35,
    });
    this.darkNode = new THREE.MeshStandardMaterial({
      color: 0x111820,
      emissive: new THREE.Color(0x88eeff),
      emissiveIntensity: 5,
      toneMapped: false,
      metalness: 0.85,
      roughness: 0.25,
    });
    this.coreEdge = new THREE.MeshStandardMaterial({
      color: 0x0a0c10,
      emissive: new THREE.Color(0xddf8ff),
      emissiveIntensity: 6,
      toneMapped: false,
      metalness: 0.2,
      roughness: 0.15,
    });

    const pinkBase = {
      color: 0xff5fd2,
      metalness: 0,
      roughness: 0.04,
      emissive: new THREE.Color(0xff2fbf),
      emissiveIntensity: 0.55,
      envMapIntensity: 2,
      clearcoat: 1,
      toneMapped: false,
    } as const;
    this.pinkEdge =
      this.allowTransmission
        ? new THREE.MeshPhysicalMaterial({
            ...pinkBase,
            transmission: 1,
            thickness: 0.35,
            ior: 1.45,
            dispersion: 0.25,
            transparent: true,
            depthWrite: false,
          })
        : new THREE.MeshStandardMaterial({
            color: pinkBase.color,
            emissive: pinkBase.emissive,
            emissiveIntensity: 1.8,
            metalness: 0,
            roughness: 0.06,
            toneMapped: false,
          });
    this.pinkNode = new THREE.MeshStandardMaterial({
        color: 0xff7ae8,
        emissive: new THREE.Color(0xff40c8),
        emissiveIntensity: 2.2,
        toneMapped: false,
        metalness: 0,
        roughness: 0.08,
      });

    const tube = 0.028;
    const coreTube = tube * 0.4;
    for (let i = 0; i < CELL_COUNT; i++) {
      const anchor = new THREE.Group();
      anchor.name = `TesseractCell_${i}`;
      const body = new Tesseract({
        radius: RADIUS,
        tube,
        node: 0.075,
        edgeMaterial: this.darkEdge,
        nodeMaterial: this.darkNode,
      });
      const core = new Tesseract({
        radius: RADIUS * 0.92,
        tube: coreTube,
        node: 0.04,
        edgeMaterial: this.coreEdge,
        nodeMaterial: this.darkNode,
      });
      body.renderOrder = 3;
      core.renderOrder = 4;
      anchor.add(body, core);
      this.group.add(anchor);
      this.cells.push({ anchor, body, core, index: i });
    }
  }

  update(
    time: number,
    blackRatio: number,
    transformRatio: number,
    camera: THREE.Camera,
  ) {
    const parent = this.group.parent;
    if (!parent || blackRatio <= 0.001) {
      this.group.visible = false;
      return;
    }

    const reveal = blackRatio <= 0 ? 0 : 2 ** (10 * (THREE.MathUtils.smoothstep(0, 0.1, blackRatio) - 1));
    this.group.visible = reveal > 0.002;
    if (!this.group.visible) return;

    const travel = goalBlackTravelOffset(blackRatio);
    this._camLocal.copy(camera.position);
    parent.updateMatrixWorld(true);
    parent.worldToLocal(this._camLocal);
    const camZ = this._camLocal.z;

    const pinkPhase =
      transformRatio > 0.42 && blackRatio > 0.52 && blackRatio < 0.92;
    const distances: Array<{ cell: Cell; dist: number; z: number }> = [];

    for (const cell of this.cells) {
      let z = -cell.index * SPACING - travel;
      while (z > camZ + SPACING * 0.5) z -= TUNNEL_LENGTH;
      while (z < camZ - TUNNEL_LENGTH - SPACING) z += TUNNEL_LENGTH;
      cell.anchor.position.z = z;

      const phase = cell.index;
      const angles = {
        xw: time * 0.12 + phase * 0.35,
        yw: time * 0.09 + phase * 0.2,
        zw: time * 0.07 + phase * 0.11,
      };
      cell.body.update(angles);
      cell.core.update({
        xw: angles.xw + 0.4,
        yw: angles.yw - 0.25,
        zw: angles.zw + 0.18,
      });

      const fade = THREE.MathUtils.clamp(reveal * (0.35 + 0.65 * (1 - Math.abs(z - camZ) / (TUNNEL_LENGTH * 0.5))), 0, 1);
      cell.body.visible = fade > 0.01;
      cell.core.visible = fade > 0.02;
      cell.body.scale.setScalar(0.85 + 0.15 * fade);
      cell.core.scale.setScalar(0.85 + 0.15 * fade);

      this._scratch.set(0, 0, z);
      cell.anchor.localToWorld(this._scratch);
      parent.worldToLocal(this._scratch);
      distances.push({ cell, dist: Math.abs(this._scratch.z - camZ), z });
    }

    const pinkIds = new Set<number>();
    if (pinkPhase) {
      distances
        .sort((a, b) => a.dist - b.dist)
        .slice(0, PINK_CELL_LIMIT)
        .forEach((entry) => pinkIds.add(entry.cell.index));
    }

    for (const cell of this.cells) {
      const usePink = pinkIds.has(cell.index);
      const edgeMat = usePink ? this.pinkEdge : this.darkEdge;
      const nodeMat = usePink ? this.pinkNode : this.darkNode;
      const [bodyEdges, bodyNodes] = cell.body.children;
      if (bodyEdges instanceof THREE.InstancedMesh) bodyEdges.material = edgeMat;
      if (bodyNodes instanceof THREE.InstancedMesh) bodyNodes.material = nodeMat;
      if (usePink) {
        cell.core.visible = false;
      } else if (cell.body.visible) {
        cell.core.visible = true;
      }
    }
  }

  dispose() {
    for (const cell of this.cells) {
      cell.body.dispose();
      cell.core.dispose();
    }
    this.cells.length = 0;
    this.darkEdge.dispose();
    this.darkNode.dispose();
    this.coreEdge.dispose();
    this.pinkEdge.dispose();
    this.pinkNode.dispose();
    this.group.clear();
  }
}