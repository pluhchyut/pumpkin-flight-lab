// All dimensions are inches. These are outside-to-outside frame dimensions.
export const FRAME_HEIGHT = 96;
export const FRAME_LENGTH = 96;
export const DEFAULT_WIDTH = 48;
export const TIMBER_THICKNESS = 1.5;
export const TIMBER_DEPTH = 5.5;
export const TIMBER_STOCK = '2 × 6 nominal · 1½ × 5½ in actual';
// Base/cross rails stand on edge; the trough boards lie flat on top.
export const TROUGH_TOP = TIMBER_DEPTH + TIMBER_THICKNESS;
const BRACE_DEPTH = TIMBER_DEPTH;
const BRACE_THICKNESS = TIMBER_THICKNESS;

export function makeFrame(width = DEFAULT_WIDTH) {
  if (!Number.isFinite(width) || width < 30 || width > 72) {
    throw new RangeError('Frame width must be between 30 and 72 inches.');
  }
  const height = FRAME_HEIGHT, length = FRAME_LENGTH;
  const members = [];
  function box(id, name, group, center, size, measuredLength, start, end) {
    members.push({ id, name, group, kind: 'box', center, size, measuredLength, start, end, stock: TIMBER_STOCK });
  }
  for (const [side, sign] of [['left', -1], ['right', 1]]) {
    const z = sign * (width / 2 - TIMBER_THICKNESS / 2);
    box(`rail-${side}`, `${side === 'left' ? 'Far' : 'Near'} base rail`, 'Base rails', [0, TIMBER_DEPTH / 2, z], [length, TIMBER_DEPTH, TIMBER_THICKNESS], length, [-length/2, TIMBER_DEPTH/2, z], [length/2, TIMBER_DEPTH/2, z]);
    box(`post-${side}`, `${side === 'left' ? 'Far' : 'Near'} upright`, 'Uprights', [0, (height + TIMBER_DEPTH) / 2, z], [TIMBER_DEPTH, height - TIMBER_DEPTH, TIMBER_THICKNESS], height - TIMBER_DEPTH, [0, TIMBER_DEPTH, z], [0, height, z]);
    for (const direction of [-1, 1]) {
      const footX = direction * 44;
      const headX = direction * TIMBER_DEPTH / 2;
      const footY = TIMBER_DEPTH, headY = height - 7;
      const run = Math.abs(headX-footX), rise = headY-footY;
      const centerLength = Math.hypot(run, rise);
      // A constant-width board, seated horizontally at its foot and cut vertically
      // against the post. Polygon end cuts keep every timber within the envelope.
      const footHalf = BRACE_DEPTH / (2 * rise / centerLength);
      const headHalf = BRACE_DEPTH / (2 * run / centerLength);
      const polygon = [
        [footX-footHalf, footY],
        [footX+footHalf, footY],
        [headX, headY + direction*headHalf],
        [headX, headY - direction*headHalf],
      ];
      // Order around the profile consistently regardless of which way it leans.
      const cx = polygon.reduce((s,p)=>s+p[0],0)/4, cy = polygon.reduce((s,p)=>s+p[1],0)/4;
      polygon.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));
      const axis = [(headX-footX)/centerLength, rise/centerLength];
      const projections = polygon.map(p=>p[0]*axis[0]+p[1]*axis[1]);
      members.push({ id: `brace-${side}-${direction}`, name: `${side === 'left' ? 'Far' : 'Near'} diagonal brace`, group: 'Diagonal braces', kind: 'brace', polygon, z, thickness: BRACE_THICKNESS, measuredLength: centerLength, blankLength: Math.max(...projections)-Math.min(...projections), start: [footX,footY,z], end: [headX,headY,z], angle: Math.atan2(rise,run)*180/Math.PI, stock: '2 × 6 nominal · 1½ × 5½ in actual' });
    }
  }
  for (const [i,x] of [-length/2+TIMBER_THICKNESS/2,0,length/2-TIMBER_THICKNESS/2].entries()) {
    box(`tie-${i}`, `${i === 1 ? 'Middle' : i === 0 ? 'Rear' : 'Front'} cross rail`, 'Cross rails', [x,TIMBER_DEPTH/2,0], [TIMBER_THICKNESS,TIMBER_DEPTH,width-2*TIMBER_THICKNESS], width-2*TIMBER_THICKNESS, [x,TIMBER_DEPTH/2,-width/2+TIMBER_THICKNESS], [x,TIMBER_DEPTH/2,width/2-TIMBER_THICKNESS]);
  }
  return { height, length, width, members, timberThickness: TIMBER_THICKNESS, timberDepth: TIMBER_DEPTH };
}

export function armMember(longFeet, shortFeet) {
  const measuredLength=(longFeet+shortFeet)*12;
  return {id:'throwing-arm',name:'Throwing arm',kind:'box',size:[TIMBER_DEPTH,measuredLength,TIMBER_THICKNESS],measuredLength,longLength:longFeet*12,shortLength:shortFeet*12,stock:TIMBER_STOCK};
}

export function troughMembers(length, centerX) {
  return [-1,0,1].map((side,i)=>({id:`trough-${i}`,name:`Trough board ${i+1}`,kind:'box',stock:TIMBER_STOCK,measuredLength:length,size:[length,TIMBER_THICKNESS,TIMBER_DEPTH],center:[centerX,TIMBER_DEPTH+TIMBER_THICKNESS/2,side*TIMBER_DEPTH]}));
}

export function memberBounds(member) {
  if (member.kind === 'box') {
    return { min: member.center.map((v,i)=>v-member.size[i]/2), max: member.center.map((v,i)=>v+member.size[i]/2) };
  }
  return {
    min: [Math.min(...member.polygon.map(p=>p[0])),Math.min(...member.polygon.map(p=>p[1])),member.z-member.thickness/2],
    max: [Math.max(...member.polygon.map(p=>p[0])),Math.max(...member.polygon.map(p=>p[1])),member.z+member.thickness/2],
  };
}

export function frameBounds(frame) {
  const bounds = frame.members.map(memberBounds);
  return { min: [0,1,2].map(i=>Math.min(...bounds.map(b=>b.min[i]))), max: [0,1,2].map(i=>Math.max(...bounds.map(b=>b.max[i]))) };
}

export function feetInches(inches) {
  const quarters = Math.round(inches*4);
  const feet = Math.floor(quarters/48);
  const whole = Math.floor((quarters%48)/4);
  const fraction = ['', '¼', '½', '¾'][quarters%4];
  return `${feet}′ ${whole}${fraction}″`;
}
