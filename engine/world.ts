// The 3D world of a film: sky, sun, lamps, fog, the places of the story and the flat people standing in them.
import * as THREE from "three";
import { V, Batch } from "./geo";
import { ctex, cloudHD } from "./paint";
import { lightMix, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { CARD_K } from "./cardshade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, BODY, SUN, setLight } from "./stage";
import { Crew, GEOS } from "./crew";
import { boxer, Bx, grp } from "./props";
import { FPS, Film, Take, V3, hash } from "./path";

export type Now = { f: number; k: number; take: Take; K: WorldLook; L: LightPreset; cam: THREE.PerspectiveCamera; at: Film["at"] };
/** what a place gets to build itself. b / bx = still things; move() = a group that you may turn and shift in pose() */
export type Kit3 = { g: THREE.Group; b: Batch; bx: Bx; at: Film["at"]; move: (fn: (b: Batch, bx: Bx) => void) => THREE.Group; add: <T extends THREE.Object3D>(o: T) => T;
  /** a light pool: lamp, fire, window, screen. At most four per place. */ lamp: (pos: V3, color: string, reach?: number, power?: number) => Lamp };
export type Lamp = { pos: THREE.Vector3; color: THREE.Color; reach: number; power: number };
export type Place = (k: Kit3) => void | ((n: Now) => void);
export type FilmSource = { places: Record<string, Place>; cast: (c: Crew) => void };

const discTex = () => ctex("sunDisc", 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 58, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const haloTex = () => ctex("sunHalo", 256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(0.25, "rgba(255,255,255,.4)"); r.addColorStop(0.6, "rgba(255,255,255,.12)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private fxs: Fx[] = []; private acts: Record<string, Actor[]> = {};
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55); private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private disc: THREE.Sprite; private halo: THREE.Sprite; private stars: THREE.Points; private clouds: THREE.Mesh[] = [];
  private suns = new Map<string, THREE.Vector3>();
  private places: Record<string, { g: THREE.Group; pose: void | ((n: Now) => void); lamps: Lamp[] }> = {};
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(private film: Film, private src: FilmSource) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat); this.sky.renderOrder = -2; this.sky.frustumCulled = false;
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6, 4.4, 2.4), fog: false, depthWrite: false }));
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.disc.renderOrder = -0.5; this.halo.renderOrder = 5;
    const sp: number[] = []; for (let i = 0; i < 420; i++) { const a = hash(i, 1) * 6.283, e = 0.06 + 1.3 * hash(i, 2) ** 1.4; sp.push(1000 * Math.cos(a) * Math.cos(e), 1000 * Math.sin(e), 1000 * Math.sin(a) * Math.cos(e)); }
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: new THREE.Color(1.1, 1.15, 1.4), size: 4.5, sizeAttenuation: true, fog: false, depthWrite: false, transparent: true }));
    this.stars.renderOrder = -1.5; this.stars.frustumCulled = false;
    for (const m of [this.sky, this.disc, this.halo, this.stars]) { m.layers.set(NOINK); m.frustumCulled = false; R.add(m); }
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); R.add(this.hemi, this.sun, this.sun.target);
    const cl = [0, 1, 2, 3].map((k) => cloudHD(k));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60, w = 150 + (i % 4) * 34;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cl[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); m.renderOrder = -1; this.clouds.push(m); R.add(m);
    }
  }
  /** a place is built the first time the film goes there */
  private placeOf(name: string) {
    if (this.places[name]) return this.places[name];
    const make = this.src.places[name]; if (!make) throw new Error(`The film goes to "${name}", but places has only: ${Object.keys(this.src.places).join(", ")}`);
    const g = new THREE.Group(), b = new Batch(), lamps: Lamp[] = [];
    const pose = make({ g, b, bx: boxer(b), at: this.film.at, move: (fn) => grp(g, fn), add: (o) => { g.add(o); return o; },
      lamp: (p, c, reach = 6, power = 1) => { if (lamps.length > 3) throw new Error(`"${name}" has more than four lamps`); const l = { pos: V(...p), color: new THREE.Color(c), reach, power }; lamps.push(l); return l; } });
    b.build(g); this.root.add(g);
    return (this.places[name] = { g, pose, lamps });
  }
  /** camera-relative sun, frozen for a whole take so that shadows never swim */
  private sunOf(t: Take, L: LightPreset, key: string) {
    const id = t.id + key; let v = this.suns.get(id); if (v) return v;
    let fx = 0, fz = 0; const n0 = Math.max(1, Math.floor((t.b - t.a) / 24));
    for (let f = t.a; f < t.b; f += n0) { const c = this.film.cam(t, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n; const az = (L.az * Math.PI) / 180, el = (L.el * Math.PI) / 180;
    v = V((fx * Math.cos(az) - fz * Math.sin(az)) * Math.cos(el), Math.sin(el), (fz * Math.cos(az) + fx * Math.sin(az)) * Math.cos(el)).normalize(); this.suns.set(id, v); return v;
  }
  private actor(geo: string, i: number) { const l = (this.acts[geo] ??= []); while (l.length <= i) l.push(new Actor(this.root, GEOS[geo] ?? BODY)); return l[i]; }

  update(t: Take, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const c = this.film.cam(t, f), [la, lb, lk] = this.film.lightAt(t, f), { L, K } = lightMix(la, lb, lk);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll); cam.fov = c.fov; cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const look = V(...c.look), dist = cam.position.distanceTo(look);
    // ---- sun, two-tone colours, lamps
    const sd = la === lb || lk >= 1 ? this.sunOf(t, L, lb) : this.sunOf(t, lightMix(la, la, 1).L, la).clone().lerp(this.sunOf(t, lightMix(lb, lb, 1).L, lb), lk).normalize();
    SUN.copy(sd); setLight(K.grade === "golden");
    const R = Math.min(95, Math.max(K.grade === "golden" ? 30 : 12, dist * 1.15 + 7)), sc = this.sun.shadow.camera;
    this.sun.position.copy(look).addScaledVector(sd, 220); this.sun.target.position.copy(look); sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix(); this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (R / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint); CARD_K.uDim.value = L.charDim;
    // ---- sky, fog, clouds, stars
    const su = this.skyMat.uniforms, e = K.sky.e.map((d) => (d * Math.PI) / 180); K.sky.c.forEach((h, i) => untone(h, su["c" + i].value)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position); this.stars.visible = L.stars > 0.05; (this.stars.material as THREE.PointsMaterial).opacity = L.stars;
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    this.disc.visible = this.halo.visible = K.grade === "golden";
    if (this.disc.visible) { this.disc.position.copy(cam.position).addScaledVector(sd, 900); this.disc.scale.setScalar(54); this.halo.position.copy(this.disc.position); this.halo.scale.setScalar(800); this.halo.material.color.set(L.sunDisc).multiplyScalar(1.3); }
    for (const m of this.clouds) { m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).color.set(K.cloud).multiplyScalar(1.08); }
    // ---- the place
    const now: Now = { f, k: f - t.a, take: t, K, L, cam, at: this.film.at }, pl = this.placeOf(t.place);
    for (const n in this.places) this.places[n].g.visible = n === t.place;
    if (pl.pose) pl.pose(now);
    for (let i = 0; i < 4; i++) { const l = pl.lamps[i]; if (l) { TONE.uLampP.value[i].set(l.pos.x, l.pos.y, l.pos.z, l.reach); TONE.uLampC.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.power); } else TONE.uLampC.value[i].set(0, 0, 0); }
    // ---- people and effects
    const crew = new Crew(f, t, this.film, cam); this.src.cast(crew);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const count: Record<string, number> = {}, used: Actor[] = [], fused: Fx[] = [];
    for (const p of crew.out.places) {
      const s = p.scale ?? 1, geo = p.geo ?? "body"; const own = p.size && geo !== "body" ? Math.hypot(p.size[0], p.size[1]) / p.size[2] * 0.00216 : 0; // big own figures stay visible at the edge
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * s, p.z), Math.max(1.9, own) * Math.max(1, s)))) continue;
      const a = this.actor(geo, (count[geo] = (count[geo] ?? 0) + 1) - 1), [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw); a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0); a.mesh.scale.set(p.mirror ? -s : s, s, s); a.mesh.castShadow = K.grade === "golden"; used.push(a);
    }
    for (const g in this.acts) for (let i = count[g] ?? 0; i < this.acts[g].length; i++) this.acts[g][i].mesh.visible = false;
    let n = 0;
    for (const p of crew.out.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      while (this.fxs.length <= n) this.fxs.push(new Fx(this.root)); const x = this.fxs[n++];
      x.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); x.use(!!p.soft); x.mesh.visible = true; x.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) x.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0); else { x.mesh.quaternion.copy(cam.quaternion); x.mesh.rotateZ(p.rot ?? 0); }
      x.mesh.scale.set(p.w, p.h, 1); fused.push(x);
    }
    for (let i = n; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush(); for (const a of used) a.bind(); for (const x of fused) x.bind();
    return c;
  }
}
export { FPS };
