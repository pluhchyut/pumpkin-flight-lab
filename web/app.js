import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { makeFrame, frameBounds, feetInches, DEFAULT_WIDTH } from './frame-geometry.js';
import { TimberInspector } from './timber-inspector.js';

const $ = selector => document.querySelector(selector);
const IN = .0254;
const viewer = $('#viewer');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9ede2');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
viewer.appendChild(renderer.domElement);
renderer.domElement.setAttribute('aria-label', 'Interactive 8-foot by 8-foot timber frame');
const labelRenderer = new CSS2DRenderer();
Object.assign(labelRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
viewer.appendChild(labelRenderer.domElement);
const camera = new THREE.OrthographicCamera(-3, 3, 2.1, -2.1, .01, 100);
const controls = new OrbitControls(camera, renderer.domElement);
const inspector = new TimberInspector(viewer, renderer.domElement, camera, scene);
controls.enableDamping = true;
controls.minZoom = .5;
controls.maxZoom = 4;
scene.add(new THREE.HemisphereLight(0xffffff, 0x738661, 2.7));
const sun = new THREE.DirectionalLight(0xfff3db, 3);
sun.position.set(-3, 8, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
sun.shadow.normalBias = .02;
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0xe1e7d7, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.008;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(12.192, 40, 0xbdcab0, 0xd0dbc4);
grid.material.transparent = true;
grid.material.opacity = .6;
scene.add(grid);

const grainCanvas = document.createElement('canvas');
grainCanvas.width = 256; grainCanvas.height = 128;
const ctx = grainCanvas.getContext('2d');
ctx.fillStyle = '#c9aa7d'; ctx.fillRect(0, 0, 256, 128);
let seed = 12;
const random = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
for (let i = 0; i < 150; i++) {
  ctx.strokeStyle = `rgba(87,58,27,${random() * .15})`;
  ctx.lineWidth = random() * 1.4;
  const y = random() * 128;
  ctx.beginPath(); ctx.moveTo(0, y);
  ctx.bezierCurveTo(75, y + random() * 3, 155, y - random() * 3, 256, y + random() * 2);
  ctx.stroke();
}
const texture = new THREE.CanvasTexture(grainCanvas);
texture.colorSpace = THREE.SRGBColorSpace;
const wood = new THREE.MeshStandardMaterial({ color: 0xedd1a0, map: texture, roughness: .86 });
const selectedWood = new THREE.MeshStandardMaterial({ color: 0xe3a35c, map: texture, roughness: .86, emissive: 0x3e2005, emissiveIntensity: .12 });
const dimensionMaterial = new THREE.LineBasicMaterial({ color: 0x698360, transparent: true, opacity: .8 });
const selectionMaterial = new THREE.LineBasicMaterial({ color: 0xbb783e });
const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x8b6e49, transparent: true, opacity: .15 });
let timberGroup, dimensionsGroup, memberLabels, selectedDimension, frame;
let meshes = [], selectedId = null, view = 'iso';
const V = p => new THREE.Vector3(...p.map(x => x * IN));

function clearGroup(group) {
  if (!group) return;
  scene.remove(group);
  group.traverse(object => {
    object.geometry?.dispose();
    if (object.element) object.element.remove();
  });
}
function line(group, points, material = dimensionMaterial) {
  const object = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(V)), material);
  group.add(object);
  return object;
}
function label(group, text, position, className = 'dimension-label', small = '') {
  const div = document.createElement('div');
  div.className = className;
  div.append(document.createTextNode(text));
  if (small) { const detail = document.createElement('small'); detail.textContent = small; div.append(detail); }
  const object = new CSS2DObject(div);
  object.position.copy(V(position));
  group.add(object);
  return object;
}
function dimension(group, a, b, tick, text, caption, witnessA, witnessB) {
  const element = new THREE.Group();
  group.add(element);
  line(element, [a, b]);
  for (const p of [a, b]) line(element, [p.map((x,i) => x-tick[i]), p.map((x,i) => x+tick[i])]);
  if (witnessA) line(element, [witnessA, a]);
  if (witnessB) line(element, [witnessB, b]);
  label(element, text, a.map((x,i) => (x+b[i])/2), 'dimension-label', caption);
  return element;
}
function addMember(member) {
  let geometry;
  if (member.kind === 'box') {
    geometry = new THREE.BoxGeometry(...member.size.map(x => x * IN));
  } else {
    const shape = new THREE.Shape();
    member.polygon.forEach(([x,y],i) => i ? shape.lineTo(x*IN,y*IN) : shape.moveTo(x*IN,y*IN));
    shape.closePath();
    geometry = new THREE.ExtrudeGeometry(shape, { depth: member.thickness * IN, bevelEnabled: false, steps: 1 });
  }
  const mesh = new THREE.Mesh(geometry, wood);
  if (member.kind === 'box') mesh.position.copy(V(member.center));
  else mesh.position.z = (member.z-member.thickness/2) * IN;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.member = member;
  timberGroup.add(mesh);
  meshes.push(mesh);
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edgeMaterial);
  mesh.add(outline);
}
function updateVisibleDimensions() {
  if (!dimensionsGroup) return;
  dimensionsGroup.visible = $('#dimensions').checked;
  dimensionsGroup.children.forEach(group => {
    group.visible = view === 'iso' || (view === 'side' && group.name !== 'width') || (view === 'end' && group.name !== 'length') || (view === 'top' && group.name !== 'height');
  });
  memberLabels.visible = $('#member-labels').checked;
}
function updateSchedule() {
  const rows = ['Base rails', 'Cross rails', 'Uprights', 'Diagonal braces'];
  $('#members').replaceChildren();
  for (const name of rows) {
    const members = frame.members.filter(m => m.group === name);
    const first = members[0];
    const row = document.createElement('tr');
    row.tabIndex = 0;
    row.dataset.group = name;
    row.setAttribute('aria-label', `Inspect ${name.toLowerCase()}`);
    for (const value of [name, String(members.length), feetInches(first.measuredLength)+(first.kind === 'brace' ? ' ≈' : ''), '2 × 6']) {
      const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
    }
    row.addEventListener('click', () => selectMember(first.id));
    row.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectMember(first.id); } });
    $('#members').append(row);
  }
}
function selectMember(id) {
  selectedId = id;
  const member = frame.members.find(m => m.id === id);
  if (!member) return;
  for (const mesh of meshes) mesh.material = mesh.userData.member.id === id ? selectedWood : wood;
  $('#selection').replaceChildren();
  const heading = document.createElement('h2'); heading.textContent = member.name;
  const stock = document.createElement('p'); stock.textContent = member.stock;
  const length = document.createElement('strong'); length.textContent = feetInches(member.measuredLength);
  const detail = document.createElement('span'); detail.className = 'detail';
  detail.textContent = `${member.measuredLength.toFixed(2)} in · ${member.kind === 'brace' ? 'between centerline endpoints' : 'member length'}`;
  $('#selection').append(heading, stock, length, detail);
  if (member.kind === 'brace') {
    const p = document.createElement('p');
    p.textContent = `${member.angle.toFixed(1)}° to the base. Shown profile occupies ${member.blankLength.toFixed(1)} in along the board; allow for end cuts.`;
    $('#selection').append(p);
  }
  clearGroup(selectedDimension);
  selectedDimension = new THREE.Group(); scene.add(selectedDimension);
  const offset = [0, 0, member.start[2] >= 0 ? 5 : -5];
  const a = member.start.map((x,i) => x+offset[i]), b = member.end.map((x,i) => x+offset[i]);
  line(selectedDimension, [a,b], selectionMaterial);
  line(selectedDimension, [member.start,a], selectionMaterial); line(selectedDimension, [member.end,b], selectionMaterial);
  label(selectedDimension, `${feetInches(member.measuredLength)}${member.kind === 'brace' ? ' · centerline' : ''}`, a.map((x,i) => (x+b[i])/2), 'member-label');
  document.querySelectorAll('#members tr').forEach(row => row.classList.toggle('selected', row.dataset.group === member.group));
}
function build(width) {
  const next = makeFrame(width);
  inspector.clear();
  for (const group of [timberGroup, dimensionsGroup, memberLabels, selectedDimension]) clearGroup(group);
  selectedDimension = null;
  frame = next;
  timberGroup = new THREE.Group(); dimensionsGroup = new THREE.Group(); memberLabels = new THREE.Group();
  scene.add(timberGroup, dimensionsGroup, memberLabels);
  meshes = [];
  for (const member of frame.members) addMember(member);
  const h = frame.height, l = frame.length, w = frame.width;
  dimension(dimensionsGroup, [-l/2-11,0,w/2+5], [-l/2-11,h,w/2+5], [2,0,0], '8′ 0″', 'HEIGHT', [-l/2,0,w/2], [0,h,w/2]).name = 'height';
  dimension(dimensionsGroup, [-l/2,.5,w/2+13], [l/2,.5,w/2+13], [0,0,2], '8′ 0″', 'LENGTH', [-l/2,0,w/2], [l/2,0,w/2]).name = 'length';
  dimension(dimensionsGroup, [l/2+11,.5,-w/2], [l/2+11,.5,w/2], [2,0,0], feetInches(w), 'WIDTH', [l/2,0,-w/2], [l/2,0,w/2]).name = 'width';
  for (const id of ['rail-right','post-right','brace-right-1','tie-2']) {
    const member = frame.members.find(m => m.id === id);
    const position = member.start.map((x,i) => (x+member.end[i])/2);
    position[2] += 5;
    label(memberLabels, `${feetInches(member.measuredLength)}${member.kind === 'brace' ? ' CL' : ''}`, position, 'member-label');
  }
  $('#width-output').value = feetInches(w);
  $('#width-metric').textContent = feetInches(w);
  $('#tag-width').textContent = feetInches(w);
  updateSchedule(); updateVisibleDimensions();
  if (selectedId) selectMember(selectedId);
  window.__frameMeasurement = { width: w, height: h, length: l, bounds: frameBounds(frame), members: frame.members };
}
function setView(name) {
  view = name;
  camera.zoom = 1;
  camera.up.set(0, 1, 0);
  const center = new THREE.Vector3(0, 1.15, 0);
  if (name === 'side') camera.position.set(0,1.15,8);
  else if (name === 'end') camera.position.set(8,1.15,0);
  else if (name === 'top') { camera.position.set(0,8,0); camera.up.set(0,0,-1); center.set(0,0,0); }
  else camera.position.set(4.5,3.5,6);
  controls.target.copy(center); camera.lookAt(center); controls.update(); camera.updateProjectionMatrix();
  document.querySelectorAll('[data-view]').forEach(button => { button.classList.toggle('active', button.dataset.view === name); button.setAttribute('aria-pressed', String(button.dataset.view === name)); });
  updateVisibleDimensions();
}
function setWidth(value) {
  const width = Number(value);
  if (!Number.isFinite(width) || width < 30 || width > 72 || !Number.isInteger(width)) { $('#width-number').setCustomValidity('Enter a whole number from 30 to 72 inches.'); $('#width-number').reportValidity(); return; }
  $('#width-number').setCustomValidity('');
  $('#width').value = String(width); $('#width-number').value = String(width);
  build(width);
}
$('#width').addEventListener('input', event => setWidth(event.target.value));
$('#width-number').addEventListener('change', event => setWidth(event.target.value));
$('#dimensions').addEventListener('change', updateVisibleDimensions);
$('#member-labels').addEventListener('change', updateVisibleDimensions);
for (const button of document.querySelectorAll('[data-view]')) button.addEventListener('click', () => setView(button.dataset.view));
let pointerDown;
renderer.domElement.addEventListener('pointerdown', event => { pointerDown = [event.clientX,event.clientY]; });
renderer.domElement.addEventListener('pointermove', event => {
  if (event.buttons && pointerDown && view !== 'iso' && Math.hypot(event.clientX-pointerDown[0],event.clientY-pointerDown[1]) > 5) {
    view = 'iso'; updateVisibleDimensions();
    document.querySelectorAll('[data-view]').forEach(button => { button.classList.remove('active'); button.setAttribute('aria-pressed', 'false'); });
  }
});
renderer.domElement.addEventListener('pointerup', event => {
  if (!pointerDown || Math.hypot(event.clientX-pointerDown[0],event.clientY-pointerDown[1]) > 5) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const pointer = new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1, -(event.clientY-rect.top)/rect.height*2+1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(pointer,camera);
  const hit = ray.intersectObjects(meshes,false)[0];
  if (hit) selectMember(hit.object.userData.member.id);
});
new ResizeObserver(() => {
  const { width, height } = viewer.getBoundingClientRect();
  renderer.setSize(width,height); labelRenderer.setSize(width,height);
  const span = width < 600 ? 4.7 : 4.1;
  camera.left = -span*width/height/2; camera.right = span*width/height/2;
  camera.top = span/2; camera.bottom = -span/2; camera.updateProjectionMatrix();
}).observe(viewer);
build(DEFAULT_WIDTH); setView('iso');
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene,camera); inspector.update(); labelRenderer.render(scene,camera); });
