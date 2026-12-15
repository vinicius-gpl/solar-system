// Geometria da câmera (pura): órbita, visão de planeta, olhar em volta, transição e base da tela.
import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../math/vector.type';
import { dot, length } from '../math/vector.util';
import { applyLook, blendPoses, cameraBasis, orbitAngles, orbitPose, planetPose } from './camera-math.util';

const expectClose = (actual: Vec3, expected: Vec3) => actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index], 6));

describe('orbitPose', () => {
  it('fica na distância pedida e olha para o buraco', () => {
    const pose = orbitPose(0.7, 0.2, 15);
    expect(length(pose.position)).toBeCloseTo(15);
    expect(dot(pose.forward, pose.position) / 15).toBeCloseTo(-1);
  });

  it('orbitAngles desfaz orbitPose', () => {
    const angles = orbitAngles(orbitPose(1.1, -0.3, 22).position);
    expect(angles.azimuth).toBeCloseTo(1.1);
    expect(angles.elevation).toBeCloseTo(-0.3);
    expect(angles.distance).toBeCloseTo(22);
  });
});

describe('applyLook', () => {
  it('sem giro, a direção não muda', () => {
    expectClose(applyLook([0, 0, -1], 0, 0), [0, 0, -1]);
  });

  it('pitch positivo olha para cima', () => {
    expect(applyLook([0, 0, -1], 0, 0.5)[1]).toBeGreaterThan(0);
  });
});

describe('planetPose', () => {
  it('a câmera fica acima e atrás do planeta, mais longe do buraco que ele', () => {
    const planet = { position: [26, 0, 0] as Vec3, radius: 0.42 };
    const pose = planetPose(planet, { zoom: 4, yaw: 0, pitch: 0 });
    expect(pose.position[1]).toBeGreaterThan(0);
    expect(length(pose.position)).toBeGreaterThan(length(planet.position));
  });
});

describe('blendPoses', () => {
  it('começa na pose de origem e termina na de destino', () => {
    const from = orbitPose(0, 0.1, 15);
    const to = orbitPose(2, 0.1, 30);
    expectClose(blendPoses(from, to, 0).position, from.position);
    expectClose(blendPoses(from, to, 1).position, to.position);
  });
});

describe('cameraBasis', () => {
  it('direita, cima e frente são ortonormais, com ou sem roll', () => {
    const basis = cameraBasis(orbitPose(0.4, 0.15, 15), -0.08);
    expect(dot(basis.right, basis.up)).toBeCloseTo(0);
    expect(dot(basis.right, basis.forward)).toBeCloseTo(0);
    expect(length(basis.up)).toBeCloseTo(1);
  });
});
