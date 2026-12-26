import * as THREE from 'three';
import type { LivingWorldState } from '../core/livingWorld';
import { patchPbrMaterial } from './shaderEnhancements';

interface NpcVisual {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  headPivot: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftFoot: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightFoot: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  handAnchor: THREE.Object3D;
  baseBodyY: number;
  heightScale: number;
}

interface DogVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  legs: THREE.Group[];
  tail: THREE.Group;
  leashLine: THREE.Line;
  leashPosAttr: THREE.BufferAttribute;
}

interface CarVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  brakeLightMat: THREE.MeshStandardMaterial;
  isHoverCar: boolean;
  thrusters: THREE.Object3D[];
  hoverLight: THREE.PointLight | null;
}

interface CatVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  legs: THREE.Group[];
  tail: THREE.Group;
}

interface PigeonVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  legs: THREE.Mesh[];
}

export interface LivingWorldVisuals {
  root: THREE.Group;
  sync: (world: LivingWorldState) => void;
  dispose: () => void;
}

const _tmpHandWorld = new THREE.Vector3();
const LEASH_SEGS = 6;

/** Crisp chamfered low-poly block (bevelSegments: 1, flat-shaded facets). */
function makeChamferBox(w: number, h: number, d: number, bevel = 0.015): THREE.ExtrudeGeometry {
  const b = Math.min(bevel, w * 0.25, h * 0.25);
  const hw = w * 0.5 - b;
  const hh = h * 0.5 - b;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - b);
  shape.lineTo(hw, -hh - b);
  shape.lineTo(hw + b, -hh);
  shape.lineTo(hw + b, hh);
  shape.lineTo(hw, hh + b);
  shape.lineTo(-hw, hh + b);
  shape.lineTo(-hw - b, hh);
  shape.lineTo(-hw - b, -hh);
  shape.closePath();

  const depth = Math.max(0.01, d - b * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sharp-chamfered faceted Czech car silhouette (Škoda Favorit / Felicia / Kombi).
 * Faces local +X.
 */
function buildCarBodyGeometry(length: number, isWagon: boolean): THREE.ExtrudeGeometry {
  const hl = length * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hl + 0.07, 0.27);
  shape.lineTo(hl - 0.07, 0.27);
  shape.lineTo(hl + 0.06, 0.52);
  shape.lineTo(hl - 0.01, 0.72);
  shape.lineTo(hl - 0.16, 0.8);
  shape.lineTo(hl * 0.44, 0.86);
  shape.lineTo(hl * 0.15, 1.39);
  if (isWagon) {
    shape.lineTo(-hl * 0.86, 1.39);
    shape.lineTo(-hl * 0.96, 0.84);
  } else {
    shape.lineTo(-hl * 0.52, 1.38);
    shape.lineTo(-hl * 0.91, 0.84);
  }
  shape.lineTo(-hl - 0.05, 0.54);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.54,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.042,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.77);
  geo.computeVertexNormals();
  return geo;
}

/** Low-poly swept pigeon wing extruded silhouette extending along local +X (mirror for -X). */
function buildWingGeo(side: -1 | 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.05);
  s.lineTo(side * 0.12, 0.045);
  s.lineTo(side * 0.24, -0.02);
  s.lineTo(side * 0.2, -0.075);
  s.lineTo(side * 0.09, -0.065);
  s.lineTo(0, -0.055);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.011, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Stylized flat-shaded low-poly living Czech sídliště models & biomechanical animations:
 * - 10 full-height articulated NPCs (~1.68–1.80m) with faceted silhouettes, distinct hats/hair,
 *   scarves, bags, walking cane for Důchodkyně.
 * - 2 hexagonal faceted dogs with wedge snouts, distinct ears, collars & catenary leashes.
 * - 4 beveled Czech vintage cars (incl. olive-green Favorit hovercar with thrusters & spoiler).
 * - 3 sleek faceted cats with arched backs, triangular ears & tufted tails.
 * - 12 chiseled pigeons with iridescent collars, fanned tails & folding swept wings.
 *
 * NOTE: All living world entities face local +Z (`yaw = atan2(dx, dz)`):
 *   hip/shoulder rotation.x < 0 => swings FORWARD (+Z)
 *   knee rotation.x >= 0         => bends BACKWARD (-Z)
 *   elbow rotation.x <= 0        => bends FORWARD/UP (+Z)
 *   spine rotation.x > 0         => leans FORWARD (+Z)
 *   foot rotation.x < 0          => toes UP (+Y dorsiflexion)
 */
export function createLivingWorldVisuals(initial: LivingWorldState): LivingWorldVisuals {
  const root = new THREE.Group();
  root.name = 'LivingWorld';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const actorRim = { rimStrength: 0.2, rimPower: 3.1, heightFog: true };
  const carRim = { rimStrength: 0.24, rimPower: 2.9, heightFog: true };
  const lpMat = (params: THREE.MeshStandardMaterialParameters, rim = actorRim) =>
    tMat(patchPbrMaterial(new THREE.MeshStandardMaterial({ flatShading: true, ...params }), rim));

  // Crisp plain-color flat-shaded low-poly palette (NPCs, pets, cars, pigeons)
  const skinMat = lpMat({ color: 0xecbda0, roughness: 0.82, metalness: 0.0 });
  const skinShadeMat = lpMat({ color: 0xdca987, roughness: 0.84, metalness: 0.0 });
  const eyeMat = lpMat({ color: 0x161d26, roughness: 0.42 });
  const glintMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const scleraMat = lpMat({ color: 0xf4f6f9, roughness: 0.52 });
  const shoeMat = lpMat({ color: 0x2c333d, roughness: 0.82 });
  const soleMat = lpMat({ color: 0xe6e3d8, roughness: 0.9 });
  const bagMat = lpMat({ color: 0x825431, roughness: 0.78, metalness: 0.0 });
  const toteMat = lpMat({ color: 0xcfb994, roughness: 0.9, metalness: 0.0 });
  const brassMat = lpMat({ color: 0xe4b54a, roughness: 0.44, metalness: 0.55 });
  const caneMat = lpMat({ color: 0x624026, roughness: 0.76, metalness: 0.0 });
  const scarfColors = [0xc9493b, 0xdda13d, 0x3b768c, 0x628055, 0x9b5a78];

  const tireMat = lpMat({ color: 0x22262d, roughness: 0.92, metalness: 0.0 }, carRim);
  const rimMat = lpMat({ color: 0xdbe2ea, roughness: 0.44, metalness: 0.52 }, carRim);
  const glassMat = lpMat({ color: 0x2c5273, roughness: 0.34, metalness: 0.25 }, carRim);
  const bumperMat = lpMat({ color: 0x2d333d, roughness: 0.78, metalness: 0.08 }, carRim);
  const archMat = lpMat({ color: 0x22272f, roughness: 0.84, metalness: 0.05 }, carRim);
  const grilleMat = lpMat({ color: 0x1a1e24, roughness: 0.82, metalness: 0.12 }, carRim);
  const plateMat = lpMat({ color: 0xf2f0e8, roughness: 0.78 }, carRim);
  const plateBandMat = lpMat({ color: 0x1e56a8, roughness: 0.72 }, carRim);
  const headlightMat = lpMat(
    {
      color: 0xfff8e0,
      emissive: 0xffd27a,
      emissiveIntensity: 1.65,
      roughness: 0.3,
    },
    { rimStrength: 0, rimPower: 2.8, heightFog: true }
  );

  const collarMat = lpMat({ color: 0xc24236, roughness: 0.78 });
  const noseMat = lpMat({ color: 0x211b19, roughness: 0.68 });
  const leashMat = tMat(new THREE.LineBasicMaterial({ color: 0x382a1e }));
  const beakMat = lpMat({ color: 0xeba438, roughness: 0.76 });
  const birdLegMat = lpMat({ color: 0xc96a60, roughness: 0.82 });
  const wingTipMat = lpMat({ color: 0x3c4654, roughness: 0.84 });
  const neckSheenMat = lpMat({ color: 0x4b8f82, roughness: 0.54, metalness: 0.18 });
  const chestLightMat = lpMat({ color: 0xa2acb9, roughness: 0.84 });
  const earInnerMat = lpMat({ color: 0xd99b9b, roughness: 0.86 });

  // --- 1. Build 10 stylized low-poly full-height articulated NPCs (~1.72m) ---
  const npcVisuals: NpcVisual[] = [];

  const pelvisGeo = tGeo(makeChamferBox(0.29, 0.15, 0.19, 0.025));
  const torsoPts = [
    new THREE.Vector2(0.01, -0.02),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.148, 0.14),
    new THREE.Vector2(0.174, 0.33),
    new THREE.Vector2(0.152, 0.43),
    new THREE.Vector2(0.075, 0.455),
    new THREE.Vector2(0.01, 0.46),
  ];
  const torsoGeo = tGeo(new THREE.LatheGeometry(torsoPts, 8));
  const coatHemGeo = tGeo(new THREE.CylinderGeometry(0.146, 0.19, 0.25, 8));
  const lapelGeo = tGeo(new THREE.BoxGeometry(0.055, 0.22, 0.032));
  const beltGeo = tGeo(new THREE.CylinderGeometry(0.142, 0.142, 0.042, 8));
  const collarGeo = tGeo(new THREE.TorusGeometry(0.09, 0.032, 5, 8));
  const scarfTailGeo = tGeo(makeChamferBox(0.058, 0.18, 0.026, 0.008));
  const neckGeo = tGeo(new THREE.CylinderGeometry(0.046, 0.056, 0.095, 6));

  // Chiseled octagonal head with defined jawline
  const headPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.046, 0.012),
    new THREE.Vector2(0.078, 0.052),
    new THREE.Vector2(0.096, 0.112),
    new THREE.Vector2(0.096, 0.168),
    new THREE.Vector2(0.082, 0.214),
    new THREE.Vector2(0.01, 0.236),
  ];
  const headGeo = tGeo(new THREE.LatheGeometry(headPts, 8));
  const noseGeo = tGeo(new THREE.ConeGeometry(0.018, 0.046, 4));
  noseGeo.rotateX(Math.PI / 2);
  const earGeo = tGeo(new THREE.BoxGeometry(0.022, 0.048, 0.032));
  const eyeWhiteGeo = tGeo(new THREE.BoxGeometry(0.026, 0.02, 0.012));
  const eyePupilGeo = tGeo(new THREE.BoxGeometry(0.014, 0.016, 0.012));
  const eyeGlintGeo = tGeo(new THREE.BoxGeometry(0.005, 0.005, 0.004));
  const browGeo = tGeo(new THREE.BoxGeometry(0.032, 0.01, 0.012));

  // Hair & hat low-poly silhouettes
  const hairCapGeo = tGeo(new THREE.DodecahedronGeometry(0.11, 0));
  const hairQuiffGeo = tGeo(makeChamferBox(0.13, 0.068, 0.11, 0.015));
  const ponytailGeo = tGeo(new THREE.ConeGeometry(0.045, 0.16, 6));
  const bunGeo = tGeo(new THREE.IcosahedronGeometry(0.056, 0));
  const beanieGeo = tGeo(new THREE.CylinderGeometry(0.072, 0.108, 0.125, 8));
  const beanieRimGeo = tGeo(new THREE.TorusGeometry(0.1, 0.022, 5, 8));
  const pomGeo = tGeo(new THREE.IcosahedronGeometry(0.03, 0));
  const capBrimGeo = tGeo(makeChamferBox(0.13, 0.018, 0.095, 0.005));
  const beretGeo = tGeo(new THREE.CylinderGeometry(0.118, 0.092, 0.052, 8));

  // Tapered 6-sided faceted limbs + chunky low-poly footwear
  const upperArmGeo = tGeo(new THREE.CylinderGeometry(0.05, 0.042, 0.25, 6));
  const forearmGeo = tGeo(new THREE.CylinderGeometry(0.041, 0.032, 0.23, 6));
  const cuffGeo = tGeo(new THREE.CylinderGeometry(0.044, 0.042, 0.036, 6));
  const handGeo = tGeo(new THREE.DodecahedronGeometry(0.036, 0));
  const thighGeo = tGeo(new THREE.CylinderGeometry(0.072, 0.058, 0.38, 7));
  const calfGeo = tGeo(new THREE.CylinderGeometry(0.056, 0.042, 0.37, 7));
  const footUpperGeo = tGeo(makeChamferBox(0.096, 0.05, 0.195, 0.012));
  const footSoleGeo = tGeo(new THREE.BoxGeometry(0.102, 0.018, 0.205));
  const bagGeo = tGeo(makeChamferBox(0.125, 0.25, 0.23, 0.018));
  const bagFlapGeo = tGeo(makeChamferBox(0.135, 0.09, 0.235, 0.012));
  const strapGeo = tGeo(new THREE.BoxGeometry(0.03, 0.36, 0.018));
  const caneShaftGeo = tGeo(new THREE.CylinderGeometry(0.013, 0.01, 0.84, 5));
  const caneHandleGeo = tGeo(new THREE.BoxGeometry(0.026, 0.028, 0.12));

  for (let idx = 0; idx < initial.npcs.length; idx++) {
    const npc = initial.npcs[idx];
    const g = new THREE.Group();
    const heightScale =
      npc.role === 'Důchodkyně'
        ? 0.94
        : npc.role === 'Student'
          ? 0.98
          : npc.role === 'Pošták'
            ? 1.02
            : 0.96 + (idx % 3) * 0.025;

    const coatMat = lpMat({ color: npc.coatColor, roughness: 0.82 });
    const coatDarkMat = lpMat({ color: new THREE.Color(npc.coatColor).multiplyScalar(0.76), roughness: 0.86 });
    const pantsMat = lpMat({ color: npc.pantsColor, roughness: 0.88 });
    const hairMat = lpMat({ color: npc.hairColor, roughness: 0.84 });
    const scarfMat = lpMat({ color: scarfColors[idx % scarfColors.length], roughness: 0.86 });

    const body = new THREE.Group();
    body.scale.setScalar(heightScale);
    // Exact ground stack: hips(0.89) + hip(-0.04) + knee(-0.40) + foot(-0.39) + soleBottom(-0.060) = 0.000
    const baseBodyY = 0.89;
    body.position.set(0, baseBodyY, 0);
    g.add(body);

    const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
    pelvis.castShadow = true;
    body.add(pelvis);

    const longCoat = npc.role === 'Důchodkyně' || npc.role === 'Obyvatelka' || idx % 3 === 1;
    if (longCoat) {
      const hem = new THREE.Mesh(coatHemGeo, coatMat);
      hem.position.set(0, -0.055, 0);
      hem.scale.set(1.06, 1, 0.78);
      hem.castShadow = true;
      body.add(hem);
    }

    const torso = new THREE.Group();
    torso.position.set(0, 0.08, 0);
    body.add(torso);

    const chest = new THREE.Mesh(torsoGeo, coatMat);
    chest.scale.set(1.06, 1.0, 0.72);
    chest.castShadow = true;
    chest.receiveShadow = true;
    torso.add(chest);

    // Waist belt + lapels for crisp color-blocked silhouette
    const belt = new THREE.Mesh(beltGeo, coatDarkMat);
    belt.scale.set(1.06, 1, 0.74);
    belt.position.set(0, 0.04, 0);
    torso.add(belt);

    for (const sx of [-1, 1] as const) {
      const lapel = new THREE.Mesh(lapelGeo, coatDarkMat);
      lapel.position.set(sx * 0.052, 0.34, 0.112);
      lapel.rotation.z = sx * -0.22;
      lapel.rotation.x = -0.14;
      torso.add(lapel);
    }

    // Scarf collar + trailing scarf end
    const useScarf = idx % 2 === 0 || npc.role === 'Důchodkyně';
    const collar = new THREE.Mesh(collarGeo, useScarf ? scarfMat : coatDarkMat);
    collar.position.set(0, 0.44, 0.008);
    collar.rotation.x = Math.PI / 2 - 0.12;
    torso.add(collar);
    if (useScarf) {
      const st = new THREE.Mesh(scarfTailGeo, scarfMat);
      st.position.set(0.068, 0.36, 0.116);
      st.rotation.z = -0.18;
      st.rotation.x = -0.12;
      torso.add(st);
    }

    // Postman messenger bag or shopping tote
    if (npc.role === 'Pošták' || npc.role === 'Důchodkyně' || npc.role === 'Obyvatelka' || idx === 4) {
      const isPostal = npc.role === 'Pošták';
      const bMat = isPostal ? bagMat : toteMat;
      const bag = new THREE.Mesh(bagGeo, bMat);
      bag.position.set(-0.22, -0.02, -0.015);
      bag.rotation.z = 0.12;
      bag.castShadow = true;
      torso.add(bag);

      const flap = new THREE.Mesh(bagFlapGeo, isPostal ? coatDarkMat : bagMat);
      flap.position.set(-0.228, 0.075, -0.015);
      flap.rotation.z = 0.12;
      torso.add(flap);

      const latch = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.025, 0.028, 0.03)), brassMat);
      latch.position.set(-0.295, 0.038, 0.045);
      torso.add(latch);

      const strap = new THREE.Mesh(strapGeo, bagMat);
      strap.position.set(-0.135, 0.22, 0.085);
      strap.rotation.z = -0.36;
      torso.add(strap);
    }

    // Articulated chiseled head & neck (+Z facing)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.455, 0);
    torso.add(headPivot);

    const neck = new THREE.Mesh(neckGeo, skinShadeMat);
    neck.position.set(0, 0.04, 0);
    headPivot.add(neck);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 0.075, 0);
    head.scale.set(0.92, 1, 1.02);
    head.castShadow = true;
    headPivot.add(head);

    const nose = new THREE.Mesh(noseGeo, skinShadeMat);
    nose.position.set(0, 0.172, 0.098);
    nose.rotation.x = 0.22;
    headPivot.add(nose);

    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, skinShadeMat);
      ear.position.set(sx * 0.092, 0.178, -0.005);
      ear.rotation.y = sx * -0.18;
      headPivot.add(ear);

      const ew = new THREE.Mesh(eyeWhiteGeo, scleraMat);
      ew.position.set(sx * 0.033, 0.194, 0.084);
      headPivot.add(ew);
      const ep = new THREE.Mesh(eyePupilGeo, eyeMat);
      ep.position.set(sx * 0.033, 0.194, 0.089);
      headPivot.add(ep);
      const eg = new THREE.Mesh(eyeGlintGeo, glintMat);
      eg.position.set(sx * 0.033 + 0.004, 0.199, 0.096);
      headPivot.add(eg);

      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(sx * 0.033, 0.214, 0.086);
      brow.rotation.z = sx * -0.08;
      headPivot.add(brow);
    }

    if (npc.hatColor !== null) {
      const hatMat = lpMat({ color: npc.hatColor, roughness: 0.84 });
      if (npc.role === 'Důchodkyně') {
        const beret = new THREE.Mesh(beretGeo, hatMat);
        beret.position.set(0.008, 0.278, -0.01);
        beret.rotation.z = -0.14;
        beret.castShadow = true;
        headPivot.add(beret);
      } else {
        const beanie = new THREE.Mesh(beanieGeo, hatMat);
        beanie.position.set(0, 0.285, -0.004);
        beanie.scale.set(1.0, 1.0, 1.06);
        beanie.castShadow = true;
        headPivot.add(beanie);
        const rim = new THREE.Mesh(beanieRimGeo, hatMat);
        rim.position.set(0, 0.232, 0.0);
        rim.rotation.x = Math.PI / 2;
        headPivot.add(rim);
        if (npc.role === 'Pošták' || idx % 2 === 1) {
          const brim = new THREE.Mesh(capBrimGeo, hatMat);
          brim.position.set(0, 0.228, 0.098);
          brim.rotation.x = 0.16;
          headPivot.add(brim);
        } else {
          const pom = new THREE.Mesh(pomGeo, scarfMat);
          pom.position.set(0, 0.365, -0.015);
          headPivot.add(pom);
        }
      }
    } else {
      const hair = new THREE.Mesh(hairCapGeo, hairMat);
      hair.position.set(0, 0.252, -0.016);
      hair.scale.set(0.95, 0.86, 1.02);
      hair.castShadow = true;
      headPivot.add(hair);

      const style = idx % 3;
      if (style === 0) {
        const quiff = new THREE.Mesh(hairQuiffGeo, hairMat);
        quiff.position.set(0, 0.292, 0.048);
        quiff.rotation.x = -0.28;
        headPivot.add(quiff);
      } else if (style === 1) {
        const pt = new THREE.Mesh(ponytailGeo, hairMat);
        pt.position.set(0, 0.2, -0.135);
        pt.rotation.x = -0.58;
        headPivot.add(pt);
      } else {
        const bun = new THREE.Mesh(bunGeo, hairMat);
        bun.position.set(0, 0.255, -0.12);
        headPivot.add(bun);
      }
    }

    // Articulated arms (shoulder + elbow + cuff + hand)
    const makeArm = (sx: number) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(sx * 0.205, 0.39, 0);
      torso.add(shoulder);

      const uArm = new THREE.Mesh(upperArmGeo, coatMat);
      uArm.position.set(0, -0.125, 0);
      uArm.castShadow = true;
      shoulder.add(uArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.255, 0);
      shoulder.add(elbow);

      const fArm = new THREE.Mesh(forearmGeo, coatMat);
      fArm.position.set(0, -0.115, 0);
      fArm.castShadow = true;
      elbow.add(fArm);

      const cuff = new THREE.Mesh(cuffGeo, coatDarkMat);
      cuff.position.set(0, -0.205, 0);
      elbow.add(cuff);

      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.set(0, -0.238, 0);
      elbow.add(hand);

      const handAnchor = new THREE.Object3D();
      handAnchor.position.set(0, -0.245, 0.02);
      elbow.add(handAnchor);

      return { shoulder, elbow, handAnchor };
    };
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // Walking cane for Důchodkyně in right hand
    if (npc.role === 'Důchodkyně' && !npc.hasDog) {
      const cane = new THREE.Group();
      cane.position.set(0, -0.24, 0.02);
      cane.rotation.x = 0.16;
      const shaft = new THREE.Mesh(caneShaftGeo, caneMat);
      shaft.position.set(0, -0.4, 0);
      shaft.castShadow = true;
      cane.add(shaft);
      const handle = new THREE.Mesh(caneHandleGeo, caneMat);
      handle.position.set(0, 0.02, -0.04);
      cane.add(handle);
      armR.elbow.add(cane);
    }

    // Articulated legs (hip + knee + ankle + chunky retro shoes)
    const makeLeg = (sx: number) => {
      const hip = new THREE.Group();
      hip.position.set(sx * 0.098, -0.04, 0);
      body.add(hip);

      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.set(0, -0.19, 0);
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.4, 0);
      hip.add(knee);

      const calf = new THREE.Mesh(calfGeo, pantsMat);
      calf.position.set(0, -0.19, 0);
      calf.castShadow = true;
      knee.add(calf);

      const foot = new THREE.Group();
      foot.position.set(0, -0.39, 0);
      knee.add(foot);

      const shoe = new THREE.Mesh(footUpperGeo, shoeMat);
      shoe.position.set(0, -0.026, 0.038);
      foot.add(shoe);

      const sole = new THREE.Mesh(footSoleGeo, soleMat);
      sole.position.set(0, -0.051, 0.038);
      foot.add(sole);

      return { hip, knee, foot };
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    root.add(g);
    npcVisuals.push({
      root: g,
      body,
      torso,
      headPivot,
      leftHip: legL.hip,
      leftKnee: legL.knee,
      leftFoot: legL.foot,
      rightHip: legR.hip,
      rightKnee: legR.knee,
      rightFoot: legR.foot,
      leftShoulder: armL.shoulder,
      leftElbow: armL.elbow,
      rightShoulder: armR.shoulder,
      rightElbow: armR.elbow,
      handAnchor: armR.handAnchor,
      baseBodyY,
      heightScale,
    });
  }

  // --- 2. Build 2 faceted low-poly dogs + curved sagging leashes ---
  const dogVisuals: DogVisual[] = [];
  const dogTorsoGeo = tGeo(new THREE.CylinderGeometry(0.105, 0.132, 0.44, 6));
  dogTorsoGeo.rotateX(Math.PI / 2);
  const dogChestGeo = tGeo(new THREE.DodecahedronGeometry(0.132, 0));
  const dogNeckGeo = tGeo(new THREE.CylinderGeometry(0.068, 0.088, 0.15, 6));
  const dogHeadGeo = tGeo(new THREE.DodecahedronGeometry(0.112, 0));
  const dogSnoutGeo = tGeo(new THREE.CylinderGeometry(0.038, 0.058, 0.145, 5));
  dogSnoutGeo.rotateX(Math.PI / 2);
  const dogFlopEarGeo = tGeo(makeChamferBox(0.044, 0.13, 0.068, 0.008));
  const dogPointEarGeo = tGeo(new THREE.ConeGeometry(0.044, 0.13, 4));
  const dogLegGeo = tGeo(new THREE.CylinderGeometry(0.034, 0.025, 0.25, 5));
  const dogPawGeo = tGeo(makeChamferBox(0.054, 0.036, 0.078, 0.008));
  const dogTailGeo = tGeo(new THREE.ConeGeometry(0.032, 0.26, 5));
  dogTailGeo.rotateX(-Math.PI / 2.6);
  const dogCollarGeo = tGeo(new THREE.TorusGeometry(0.08, 0.017, 4, 6));

  for (let dIdx = 0; dIdx < initial.dogs.length; dIdx++) {
    const dog = initial.dogs[dIdx];
    const g = new THREE.Group();
    const bodyMat = lpMat({ color: dog.bodyColor, roughness: 0.82 });
    const accentMat = lpMat({ color: dog.accentColor, roughness: 0.84 });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 0.34, 0);
    g.add(bodyGroup);

    const torso = new THREE.Mesh(dogTorsoGeo, bodyMat);
    torso.scale.set(0.95, 1.0, 1.05);
    torso.castShadow = true;
    bodyGroup.add(torso);

    const chest = new THREE.Mesh(dogChestGeo, accentMat);
    chest.position.set(0, -0.005, 0.19);
    chest.scale.set(0.92, 1.02, 0.88);
    bodyGroup.add(chest);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.08, 0.24);
    bodyGroup.add(headPivot);

    const neck = new THREE.Mesh(dogNeckGeo, bodyMat);
    neck.position.set(0, 0.045, 0.035);
    neck.rotation.x = 0.55;
    headPivot.add(neck);

    const collar = new THREE.Mesh(dogCollarGeo, collarMat);
    collar.position.set(0, 0.036, 0.045);
    collar.rotation.x = 0.55;
    headPivot.add(collar);

    const tag = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.02, 0)), brassMat);
    tag.position.set(0, -0.022, 0.102);
    headPivot.add(tag);

    const head = new THREE.Mesh(dogHeadGeo, bodyMat);
    head.position.set(0, 0.105, 0.085);
    head.scale.set(0.94, 0.92, 1.08);
    head.castShadow = true;
    headPivot.add(head);

    const snout = new THREE.Mesh(dogSnoutGeo, accentMat);
    snout.position.set(0, 0.075, 0.195);
    headPivot.add(snout);

    const nose = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.024, 0)), noseMat);
    nose.position.set(0, 0.088, 0.268);
    headPivot.add(nose);

    const pointed = dIdx % 2 === 1;
    for (const sx of [-1, 1] as const) {
      const eye = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.02, 0.02, 0.015)), eyeMat);
      eye.position.set(sx * 0.052, 0.132, 0.16);
      headPivot.add(eye);

      if (pointed) {
        const ear = new THREE.Mesh(dogPointEarGeo, accentMat);
        ear.position.set(sx * 0.068, 0.215, 0.055);
        ear.rotation.z = -sx * 0.2;
        headPivot.add(ear);
      } else {
        const ear = new THREE.Mesh(dogFlopEarGeo, accentMat);
        ear.position.set(sx * 0.095, 0.12, 0.06);
        ear.rotation.z = sx * 0.34;
        ear.rotation.x = 0.18;
        headPivot.add(ear);
      }
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.07, -0.24);
    const tailMesh = new THREE.Mesh(dogTailGeo, accentMat);
    tailMesh.position.set(0, 0.1, -0.08);
    tail.add(tailMesh);
    bodyGroup.add(tail);

    const legs: THREE.Group[] = [];
    for (const [lx, lz] of [
      [-0.085, 0.19],
      [0.085, 0.19],
      [-0.085, -0.19],
      [0.085, -0.19],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, -0.05, lz);
      const lm = new THREE.Mesh(dogLegGeo, bodyMat);
      lm.position.y = -0.125;
      lm.castShadow = true;
      lp.add(lm);
      const paw = new THREE.Mesh(dogPawGeo, accentMat);
      paw.position.set(0, -0.268, 0.02);
      lp.add(paw);
      bodyGroup.add(lp);
      legs.push(lp);
    }

    const leashGeo = tGeo(new THREE.BufferGeometry());
    const leashPosAttr = new THREE.BufferAttribute(new Float32Array((LEASH_SEGS + 1) * 3), 3);
    leashGeo.setAttribute('position', leashPosAttr);
    const leashLine = new THREE.Line(leashGeo, leashMat);
    leashLine.frustumCulled = false;
    root.add(leashLine);

    root.add(g);
    dogVisuals.push({ root: g, bodyGroup, headPivot, legs, tail, leashLine, leashPosAttr });
  }

  // --- 3. Build 4 chamfered low-poly Czech vintage cars (incl. olive Favorit hovercar) ---
  const carVisuals: CarVisual[] = [];
  const wheelGeo = tGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.21, 10));
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = tGeo(new THREE.CylinderGeometry(0.185, 0.185, 0.225, 8));
  rimGeo.rotateX(Math.PI / 2);
  const spokeGeo = tGeo(new THREE.BoxGeometry(0.32, 0.045, 0.232));
  const hubGeo = tGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.245, 6));
  hubGeo.rotateX(Math.PI / 2);
  const archGeo = tGeo(new THREE.BoxGeometry(0.76, 0.28, 0.12));
  const thrusterGeo = tGeo(new THREE.ConeGeometry(0.24, 0.85, 6));
  thrusterGeo.rotateX(Math.PI);
  const mirrorGeo = tGeo(makeChamferBox(0.12, 0.095, 0.17, 0.014));

  const thrusterMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x54f0ff,
      transparent: true,
      opacity: 0.84,
    })
  );

  for (const car of initial.cars) {
    const g = new THREE.Group();
    const bodyGroup = new THREE.Group();
    g.add(bodyGroup);

    const isHoverCar = car.id === 1;
    const isWagon = car.id === 3;
    const paintColor = isHoverCar ? 0x5c7c4a : car.bodyColor;
    const paintMat = lpMat(
      {
        color: paintColor,
        roughness: 0.54,
        metalness: 0.16,
      },
      carRim
    );
    const brakeLightMat = lpMat(
      {
        color: 0xff3b30,
        emissive: 0xcc1812,
        emissiveIntensity: 1.25,
        roughness: 0.16,
      },
      { rimStrength: 0, rimPower: 2.8, heightFog: true }
    );

    const len = car.length;
    const hl = len * 0.5;

    const bodyGeo = tGeo(buildCarBodyGeometry(len, isWagon));
    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyGroup.add(body);

    // Bumpers & side rubbing strip
    const frontBumper = new THREE.Mesh(tGeo(makeChamferBox(0.18, 0.18, 1.66, 0.02)), bumperMat);
    frontBumper.position.set(hl - 0.02, 0.36, 0);
    bodyGroup.add(frontBumper);
    const rearBumper = new THREE.Mesh(tGeo(makeChamferBox(0.18, 0.18, 1.66, 0.02)), bumperMat);
    rearBumper.position.set(-hl + 0.02, 0.36, 0);
    bodyGroup.add(rearBumper);
    const sideTrim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(len * 0.86, 0.06, 1.66)), bumperMat);
    sideTrim.position.set(0, 0.52, 0);
    bodyGroup.add(sideTrim);

    // Wagon roof rails
    if (isWagon) {
      for (const rz of [-0.62, 0.62]) {
        const rail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(len * 0.52, 0.045, 0.045)), rimMat);
        rail.position.set(-hl * 0.32, 1.46, rz);
        bodyGroup.add(rail);
      }
    }

    // Greenhouse windows (preserve exact raked windshield/rear glass angles!)
    const sideWinLen = isWagon ? len * 0.48 : len * 0.34;
    const sideWinX = isWagon ? -0.44 : -0.24;
    const sideWin = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sideWinLen, 0.34, 1.6)), glassMat);
    sideWin.position.set(sideWinX, 1.11, 0);
    bodyGroup.add(sideWin);

    const windshield = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.06, 0.56, 1.44)), glassMat);
    windshield.position.set(hl * 0.3, 1.12, 0);
    windshield.rotation.z = 0.72;
    bodyGroup.add(windshield);

    const rearGlass = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.06, 0.5, 1.42)), glassMat);
    rearGlass.position.set(isWagon ? -hl * 0.9 : -hl * 0.72, 1.11, 0);
    rearGlass.rotation.z = isWagon ? -0.22 : -0.68;
    bodyGroup.add(rearGlass);

    // B-pillar bar for sharper low-poly cabin detail
    const bPillar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.08, 0.36, 1.62)), archMat);
    bPillar.position.set(-0.08, 1.11, 0);
    bodyGroup.add(bPillar);

    // Side mirrors
    for (const sz of [-0.88, 0.88]) {
      const m = new THREE.Mesh(mirrorGeo, bumperMat);
      m.position.set(hl * 0.22, 0.9, sz);
      bodyGroup.add(m);
    }

    // Grille & Czech license plates (with EU blue side band)
    const grille = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.08, 0.16, 0.86)), grilleMat);
    grille.position.set(hl + 0.04, 0.58, 0);
    bodyGroup.add(grille);
    const fPlate = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.05, 0.1, 0.44)), plateMat);
    fPlate.position.set(hl + 0.08, 0.36, 0);
    bodyGroup.add(fPlate);
    const fBand = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.055, 0.1, 0.06)), plateBandMat);
    fBand.position.set(hl + 0.082, 0.36, -0.19);
    bodyGroup.add(fBand);
    const rPlate = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.05, 0.1, 0.44)), plateMat);
    rPlate.position.set(-hl - 0.08, 0.36, 0);
    bodyGroup.add(rPlate);

    // Rear louver slats + wing spoiler on iconic green Favorit hovercar
    if (isHoverCar) {
      for (let li = 0; li < 4; li++) {
        const slat = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.06, 0.04, 1.38)), bumperMat);
        slat.position.set(-hl * 0.72 - li * 0.055, 1.24 - li * 0.09, 0);
        bodyGroup.add(slat);
      }
      const wing = new THREE.Mesh(tGeo(makeChamferBox(0.28, 0.05, 1.48, 0.01)), bumperMat);
      wing.position.set(-hl * 0.64, 1.48, 0);
      bodyGroup.add(wing);
      for (const sz of [-0.52, 0.52]) {
        const strut = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.08, 0.18, 0.05)), bumperMat);
        strut.position.set(-hl * 0.6, 1.38, sz);
        bodyGroup.add(strut);
      }
    }

    // Headlights & taillights
    for (const lz of [-0.56, 0.56]) {
      const headL = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.1, 0.16, 0.3)), headlightMat);
      headL.position.set(hl + 0.04, 0.58, lz);
      bodyGroup.add(headL);

      const tailL = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.1, 0.16, 0.34)), brakeLightMat);
      tailL.position.set(-hl - 0.04, 0.58, lz);
      bodyGroup.add(tailL);
    }

    // 4 faceted wheels with 5-spoke-style cross rims & wheel arches
    const wheels: THREE.Object3D[] = [];
    const thrusters: THREE.Object3D[] = [];
    const wx = len * 0.31;
    for (const [x, z] of [
      [wx, 0.84],
      [wx, -0.84],
      [-wx, 0.84],
      [-wx, -0.84],
    ]) {
      if (!isHoverCar) {
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(x, 0.56, z > 0 ? 0.82 : -0.82);
        bodyGroup.add(arch);
      }

      const wg = new THREE.Group();
      wg.position.set(x, 0.32, z);
      if (isHoverCar) {
        wg.rotation.x = Math.PI / 2;
        const cone = new THREE.Mesh(thrusterGeo, thrusterMat);
        cone.position.set(x, -0.15, z);
        bodyGroup.add(cone);
        thrusters.push(cone);
      }
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.castShadow = true;
      wg.add(tire);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      wg.add(rim);
      for (let sa = 0; sa < 2; sa++) {
        const spoke = new THREE.Mesh(spokeGeo, bumperMat);
        spoke.rotation.z = sa * (Math.PI / 2);
        wg.add(spoke);
      }
      const hub = new THREE.Mesh(hubGeo, rimMat);
      wg.add(hub);
      bodyGroup.add(wg);
      wheels.push(wg);
    }

    let hoverLight: THREE.PointLight | null = null;
    if (isHoverCar) {
      hoverLight = new THREE.PointLight(0x47f2ff, 10, 9.5, 1.5);
      hoverLight.position.set(0, -0.15, 0);
      bodyGroup.add(hoverLight);
    }

    g.rotation.y = car.dir === 1 ? 0 : Math.PI;
    root.add(g);
    carVisuals.push({ root: g, bodyGroup, wheels, brakeLightMat, isHoverCar, thrusters, hoverLight });
  }

  // --- 4. Build 3 sleek low-poly cats ---
  const catVisuals: CatVisual[] = [];
  const catBodyGeo = tGeo(new THREE.CylinderGeometry(0.072, 0.088, 0.34, 6));
  catBodyGeo.rotateX(Math.PI / 2);
  const catChestGeo = tGeo(new THREE.DodecahedronGeometry(0.082, 0));
  const catHeadGeo = tGeo(new THREE.DodecahedronGeometry(0.088, 0));
  const catEarGeo = tGeo(new THREE.ConeGeometry(0.034, 0.078, 3));
  const catEarInGeo = tGeo(new THREE.ConeGeometry(0.018, 0.048, 3));
  const catLegGeo = tGeo(new THREE.CylinderGeometry(0.025, 0.019, 0.145, 5));
  const catTailGeo = tGeo(new THREE.CylinderGeometry(0.015, 0.024, 0.28, 5));
  catTailGeo.rotateX(Math.PI / 3.1);
  const catEyeColors = [0x8cd147, 0xe8b535, 0x62b8c9];

  for (let cIdx = 0; cIdx < initial.cats.length; cIdx++) {
    const cat = initial.cats[cIdx];
    const g = new THREE.Group();
    const coatMat = lpMat({ color: cat.coatColor, roughness: 0.84 });
    const accentMat = lpMat({ color: cat.accentColor, roughness: 0.84 });
    const catEyeMat = lpMat({ color: catEyeColors[cIdx % catEyeColors.length], roughness: 0.22 });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 0.2, 0);
    g.add(bodyGroup);

    const body = new THREE.Mesh(catBodyGeo, coatMat);
    body.castShadow = true;
    bodyGroup.add(body);

    const chest = new THREE.Mesh(catChestGeo, accentMat);
    chest.position.set(0, 0.01, 0.14);
    chest.scale.set(0.86, 0.96, 0.72);
    bodyGroup.add(chest);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.08, 0.17);
    bodyGroup.add(headPivot);

    const head = new THREE.Mesh(catHeadGeo, coatMat);
    head.scale.set(1.06, 0.92, 0.96);
    head.castShadow = true;
    headPivot.add(head);

    const snout = new THREE.Mesh(tGeo(makeChamferBox(0.056, 0.042, 0.056, 0.008)), accentMat);
    snout.position.set(0, -0.02, 0.07);
    headPivot.add(snout);

    const nose = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.012, 0)), earInnerMat);
    nose.position.set(0, -0.008, 0.098);
    headPivot.add(nose);

    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(catEarGeo, accentMat);
      ear.position.set(sx * 0.054, 0.092, 0.01);
      ear.rotation.z = -sx * 0.18;
      headPivot.add(ear);

      const earIn = new THREE.Mesh(catEarInGeo, earInnerMat);
      earIn.position.set(sx * 0.053, 0.086, 0.024);
      earIn.rotation.z = -sx * 0.18;
      headPivot.add(earIn);

      const eye = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.02, 0.016, 0.012)), catEyeMat);
      eye.position.set(sx * 0.038, 0.022, 0.076);
      headPivot.add(eye);
      const pupil = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.007, 0.014, 0.013)), eyeMat);
      pupil.position.set(sx * 0.038, 0.022, 0.079);
      headPivot.add(pupil);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.04, -0.17);
    const tailMesh = new THREE.Mesh(catTailGeo, accentMat);
    tailMesh.position.set(0, 0.085, -0.09);
    tail.add(tailMesh);
    bodyGroup.add(tail);

    const legs: THREE.Group[] = [];
    for (const [lx, lz] of [
      [-0.056, 0.12],
      [0.056, 0.12],
      [-0.056, -0.12],
      [0.056, -0.12],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, -0.05, lz);
      const lm = new THREE.Mesh(catLegGeo, accentMat);
      lm.position.y = -0.07;
      lm.castShadow = true;
      lp.add(lm);
      bodyGroup.add(lp);
      legs.push(lp);
    }

    root.add(g);
    catVisuals.push({ root: g, bodyGroup, headPivot, legs, tail });
  }

  // --- 5. Build 12 chiseled low-poly pigeons with fanned tail & swept folding wings ---
  const pigeonVisuals: PigeonVisual[] = [];
  const pBodyGeo = tGeo(new THREE.DodecahedronGeometry(0.095, 0));
  pBodyGeo.scale(0.84, 0.78, 1.38);
  const pBreastGeo = tGeo(new THREE.DodecahedronGeometry(0.068, 0));
  const pNeckGeo = tGeo(new THREE.CylinderGeometry(0.038, 0.058, 0.068, 6));
  const pTailGeo = tGeo(new THREE.ConeGeometry(0.074, 0.165, 3));
  pTailGeo.rotateX(-Math.PI / 2);
  pTailGeo.scale(1.32, 0.22, 1);
  const pHeadGeo = tGeo(new THREE.DodecahedronGeometry(0.048, 0));
  const pBeakGeo = tGeo(new THREE.ConeGeometry(0.015, 0.058, 4));
  pBeakGeo.rotateX(Math.PI / 2);
  const pWingLGeo = tGeo(buildWingGeo(-1));
  const pWingRGeo = tGeo(buildWingGeo(1));
  const pLegGeo = tGeo(new THREE.CylinderGeometry(0.009, 0.007, 0.065, 4));
  const pFootGeo = tGeo(new THREE.BoxGeometry(0.024, 0.008, 0.032));

  for (const p of initial.pigeons) {
    const g = new THREE.Group();
    const pMat = lpMat({ color: p.tint, roughness: 0.78 });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 0.11, 0);
    g.add(bodyGroup);

    const body = new THREE.Mesh(pBodyGeo, pMat);
    body.castShadow = true;
    bodyGroup.add(body);

    const breast = new THREE.Mesh(pBreastGeo, chestLightMat);
    breast.position.set(0, -0.008, 0.068);
    breast.scale.set(0.9, 0.9, 0.72);
    bodyGroup.add(breast);

    const neck = new THREE.Mesh(pNeckGeo, neckSheenMat);
    neck.position.set(0, 0.052, 0.08);
    neck.rotation.x = 0.25;
    bodyGroup.add(neck);

    const pTail = new THREE.Mesh(pTailGeo, wingTipMat);
    pTail.position.set(0, 0.005, -0.155);
    bodyGroup.add(pTail);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.072, 0.095);
    const head = new THREE.Mesh(pHeadGeo, wingTipMat);
    head.position.set(0, 0.026, 0.012);
    headPivot.add(head);
    const beak = new THREE.Mesh(pBeakGeo, beakMat);
    beak.position.set(0, 0.02, 0.076);
    headPivot.add(beak);
    for (const sx of [-1, 1] as const) {
      const eye = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.009, 0.009, 0.009)), eyeMat);
      eye.position.set(sx * 0.036, 0.034, 0.038);
      headPivot.add(eye);
    }
    bodyGroup.add(headPivot);

    const wingL = new THREE.Group();
    wingL.position.set(-0.068, 0.025, 0.02);
    const wlm = new THREE.Mesh(pWingLGeo, wingTipMat);
    wingL.add(wlm);
    bodyGroup.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.068, 0.025, 0.02);
    const wrm = new THREE.Mesh(pWingRGeo, wingTipMat);
    wingR.add(wrm);
    bodyGroup.add(wingR);

    const legs: THREE.Mesh[] = [];
    for (const sx of [-0.032, 0.032]) {
      const leg = new THREE.Mesh(pLegGeo, birdLegMat);
      leg.position.set(sx, 0.032, 0);
      const foot = new THREE.Mesh(pFootGeo, birdLegMat);
      foot.position.set(0, -0.028, 0.01);
      leg.add(foot);
      g.add(leg);
      legs.push(leg);
    }

    root.add(g);
    pigeonVisuals.push({ root: g, bodyGroup, headPivot, wingL, wingR, legs });
  }

  return {
    root,
    sync(world: LivingWorldState) {
      const t = world.timeOfDayHours * 3600;

      for (let i = 0; i < world.npcs.length; i++) {
        const npc = world.npcs[i];
        const v = npcVisuals[i];
        const bumpTimer = npc.bumpTimer ?? 0;
        const bumpBob = bumpTimer > 0 ? Math.sin(bumpTimer * 24) * 0.06 * bumpTimer : 0;
        const waving = Boolean(npc.waveTimer && npc.waveTimer > 0);
        const moving = npc.speed > 0.1;
        const ph = npc.walkPhase;
        const sinL = Math.sin(ph);
        const cosL = Math.cos(ph);
        const sinR = -sinL;
        const cosR = -cosL;
        const speedNorm = Math.min(1, npc.speed / Math.max(0.8, npc.walkSpeed));
        const breath = Math.sin(t * 2.1 + i * 1.3);

        v.root.position.set(npc.x, Math.max(0, bumpBob), npc.z);
        v.root.rotation.y = npc.yaw;
        v.root.rotation.z = bumpTimer > 0 ? Math.sin(bumpTimer * 26) * 0.12 : 0;

        if (moving) {
          v.body.position.y = v.baseBodyY * v.heightScale + (-0.015 + Math.abs(cosL) * 0.032) * speedNorm;
          v.body.rotation.y = sinL * 0.095 * speedNorm;
          v.body.rotation.z = cosL * 0.028 * speedNorm;
          v.torso.rotation.y = -sinL * 0.14 * speedNorm;
          v.torso.rotation.x = 0.055 * speedNorm;
          v.headPivot.rotation.x = -0.04 * speedNorm;
          v.headPivot.rotation.y = sinL * 0.04 * speedNorm;

          const lHip = -sinL * 0.44 * speedNorm;
          const rHip = -sinR * 0.44 * speedNorm;
          const lKnee = (Math.max(0, cosL) * 0.72 + Math.max(0, -cosL) * Math.max(0, sinL) * 0.12 + 0.04) * speedNorm;
          const rKnee = (Math.max(0, cosR) * 0.72 + Math.max(0, -cosR) * Math.max(0, sinR) * 0.12 + 0.04) * speedNorm;

          v.leftHip.rotation.x = lHip;
          v.leftKnee.rotation.x = lKnee;
          v.leftFoot.rotation.x = -(lHip + lKnee) * 0.72 - sinL * 0.14 * speedNorm;

          v.rightHip.rotation.x = rHip;
          v.rightKnee.rotation.x = rKnee;
          v.rightFoot.rotation.x = -(rHip + rKnee) * 0.72 - sinR * 0.14 * speedNorm;

          v.leftShoulder.rotation.x = waving ? -2.35 + Math.sin((npc.waveTimer ?? 0) * 14) * 0.25 : sinL * 0.36 * speedNorm;
          v.leftShoulder.rotation.z = waving ? -0.35 : -0.08;
          v.leftElbow.rotation.x = waving ? -0.45 : -(0.24 + Math.max(0, sinL) * 0.28 * speedNorm);

          v.rightShoulder.rotation.x = npc.hasDog
            ? -0.48 + sinR * 0.12 * speedNorm
            : waving
              ? -0.2
              : sinR * 0.36 * speedNorm;
          v.rightShoulder.rotation.z = 0.08;
          v.rightElbow.rotation.x = npc.hasDog ? -0.58 : -(0.24 + Math.max(0, sinR) * 0.28 * speedNorm);
        } else {
          v.body.position.y = v.baseBodyY * v.heightScale + breath * 0.006;
          v.body.rotation.y = 0;
          v.body.rotation.z = Math.sin(t * 0.7 + i) * 0.02;
          v.torso.rotation.y = 0;
          v.torso.rotation.x = breath * 0.015;
          v.headPivot.rotation.x = 0.02 + breath * 0.012;
          v.headPivot.rotation.y = Math.sin(t * 0.55 + i * 2.1) * 0.14;

          v.leftHip.rotation.x = -0.02;
          v.leftKnee.rotation.x = 0.04;
          v.leftFoot.rotation.x = -0.02;
          v.rightHip.rotation.x = 0.02;
          v.rightKnee.rotation.x = 0.02;
          v.rightFoot.rotation.x = -0.04;

          v.leftShoulder.rotation.x = waving ? -2.35 + Math.sin((npc.waveTimer ?? 0) * 14) * 0.28 : 0.02;
          v.leftShoulder.rotation.z = waving ? -0.35 : -0.08;
          v.leftElbow.rotation.x = waving ? -0.4 : -0.22;

          v.rightShoulder.rotation.x = npc.hasDog ? -0.48 : -0.02;
          v.rightShoulder.rotation.z = 0.08;
          v.rightElbow.rotation.x = npc.hasDog ? -0.55 : -0.22;
        }
        v.root.updateMatrixWorld(true);
      }

      for (let i = 0; i < world.dogs.length; i++) {
        const dog = world.dogs[i];
        const v = dogVisuals[i];
        const ownerV = npcVisuals[dog.ownerId];
        const dogHop = dog.petTimer && dog.petTimer > 0 ? Math.abs(Math.sin(dog.petTimer * 13)) * 0.18 : 0;
        const moving = dog.speed > 0.15;
        const trotBob = moving ? Math.abs(Math.sin(dog.walkPhase)) * 0.028 : 0;
        v.root.position.set(dog.x, dogHop + trotBob, dog.z);
        v.root.rotation.y = dog.yaw;
        v.bodyGroup.rotation.x = moving ? Math.sin(dog.walkPhase * 2) * 0.04 : 0;
        v.headPivot.rotation.x = dog.petTimer && dog.petTimer > 0 ? -0.22 : Math.sin(t * 2.2 + i) * 0.05;
        v.headPivot.rotation.y = Math.sin(t * 1.1 + i * 2) * 0.14;

        const stride = moving ? Math.sin(dog.walkPhase) * 0.56 : dogHop > 0.03 ? 0.35 : 0;
        v.legs[0].rotation.x = -stride;
        v.legs[1].rotation.x = stride;
        v.legs[2].rotation.x = stride;
        v.legs[3].rotation.x = -stride;
        v.tail.rotation.y = Math.sin(dog.tailPhase) * (dog.petTimer && dog.petTimer > 0 ? 0.92 : 0.52);
        v.tail.rotation.x = dog.petTimer && dog.petTimer > 0 ? -0.35 : 0;

        if (ownerV) {
          ownerV.handAnchor.getWorldPosition(_tmpHandWorld);
          const colX = dog.x + Math.sin(dog.yaw) * 0.28;
          const colY = 0.44 + dogHop + trotBob;
          const colZ = dog.z + Math.cos(dog.yaw) * 0.28;
          for (let s = 0; s <= LEASH_SEGS; s++) {
            const u = s / LEASH_SEGS;
            const lx = _tmpHandWorld.x + (colX - _tmpHandWorld.x) * u;
            const lz = _tmpHandWorld.z + (colZ - _tmpHandWorld.z) * u;
            const sag = Math.sin(u * Math.PI) * 0.16;
            const ly = _tmpHandWorld.y + (colY - _tmpHandWorld.y) * u - sag;
            v.leashPosAttr.setXYZ(s, lx, ly, lz);
          }
          v.leashPosAttr.needsUpdate = true;
        }
      }

      for (let i = 0; i < world.cars.length; i++) {
        const car = world.cars[i];
        const v = carVisuals[i];
        const bounce = car.bouncePhase && car.bouncePhase > 0 ? Math.abs(Math.sin(car.bouncePhase * 2.2)) * 0.1 : 0;
        const idleVib = !v.isHoverCar && car.speed > 0.2 ? Math.sin(t * 28 + i) * 0.006 : 0;
        const hoverY = v.isHoverCar ? 1.55 + Math.sin(world.timeOfDayHours * 480 + i) * 0.14 + bounce : 0.01 + bounce;
        v.root.position.set(car.x, hoverY, car.z);
        v.root.rotation.y = car.dir === 1 ? 0 : Math.PI;
        v.bodyGroup.position.y = idleVib;
        v.bodyGroup.rotation.z = car.braking && car.speed > 0.3 ? -0.042 : 0;
        if (v.isHoverCar) {
          const pulse = 0.86 + Math.sin(world.timeOfDayHours * 1800) * 0.2;
          for (let ti = 0; ti < v.thrusters.length; ti++) {
            v.thrusters[ti].scale.set(1, pulse, 1);
          }
          if (v.hoverLight) v.hoverLight.intensity = 9.0 + pulse * 3.0;
        } else {
          for (let w = 0; w < v.wheels.length; w++) {
            v.wheels[w].rotation.z = -car.wheelRot;
          }
        }
        const honkBright = car.honkFlash && car.honkFlash > 0 ? 3.2 : 0;
        v.brakeLightMat.emissiveIntensity = Math.max(honkBright, car.braking ? 2.6 : 0.68);
      }

      for (let i = 0; i < world.cats.length; i++) {
        const cat = world.cats[i];
        const v = catVisuals[i];
        const catHop = cat.petTimer && cat.petTimer > 0 ? Math.abs(Math.sin(cat.petTimer * 10)) * 0.12 : 0;
        const walking = cat.state === 'walk';
        const nap = cat.state === 'nap';
        v.root.position.set(cat.x, catHop, cat.z);
        v.root.rotation.y = cat.yaw;
        v.bodyGroup.position.y = nap ? 0.11 : 0.2 + (walking ? Math.abs(Math.sin(cat.walkPhase)) * 0.014 : 0);
        v.headPivot.rotation.x = nap ? 0.28 : Math.sin(t * 1.4 + i) * 0.06;
        v.headPivot.rotation.y = nap ? 0.3 : Math.sin(t * 0.9 + i * 2) * 0.18;
        const stride = walking ? Math.sin(cat.walkPhase) * 0.48 : 0;
        v.legs[0].rotation.x = -stride;
        v.legs[1].rotation.x = stride;
        v.legs[2].rotation.x = stride;
        v.legs[3].rotation.x = -stride;
        v.tail.rotation.y = Math.sin(cat.tailPhase) * (cat.petTimer && cat.petTimer > 0 ? 0.85 : 0.42);
      }

      for (let i = 0; i < world.pigeons.length; i++) {
        const p = world.pigeons[i];
        const v = pigeonVisuals[i];
        v.root.position.set(p.x, p.y, p.z);
        v.root.rotation.y = p.yaw;
        if (p.state === 'fly') {
          const flap = Math.sin(p.wingPhase) * 0.95;
          v.bodyGroup.rotation.x = -0.18;
          v.wingL.rotation.z = flap;
          v.wingR.rotation.z = -flap;
          v.headPivot.rotation.x = -0.08;
          v.legs[0].visible = false;
          v.legs[1].visible = false;
        } else {
          v.bodyGroup.rotation.x = 0;
          v.wingL.rotation.z = 1.15;
          v.wingR.rotation.z = -1.15;
          v.headPivot.rotation.x =
            p.state === 'peck' ? Math.max(0, Math.sin(p.peckPhase)) * 0.88 : Math.sin(p.peckPhase) * 0.16;
          v.legs[0].visible = true;
          v.legs[1].visible = true;
        }
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
