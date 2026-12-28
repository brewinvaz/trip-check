import { type MapTheme, PALETTES, type Tone } from "./colors";
import { iconName } from "./shapes";

/** Marker pictures are 48 units square, drawn at three times that so they stay sharp. */
const SIZE = 48;
export const SCALE = 3;
const RADIUS = 11;
/** Where the point leaves the disc. */
const SHOULDER = 0.905;

export function canvas(): CanvasRenderingContext2D {
  const element = document.createElement("canvas");
  element.width = SIZE * SCALE;
  element.height = SIZE * SCALE;
  const pen = element.getContext("2d");
  if (!pen) throw new Error("No canvas");
  pen.scale(SCALE, SCALE);
  pen.translate(SIZE / 2, SIZE / 2);
  return pen;
}

export const picture = (pen: CanvasRenderingContext2D) =>
  pen.getImageData(0, 0, SIZE * SCALE, SIZE * SCALE);

/** A disc, with a point on top when we know which way it is going. */
function outline(pointing: boolean): Path2D {
  const path = new Path2D();
  if (pointing) {
    path.moveTo(0, -18.5);
    path.lineTo(RADIUS * Math.cos(SHOULDER), -RADIUS * Math.sin(SHOULDER));
    path.arc(0, 0, RADIUS, -SHOULDER, Math.PI + SHOULDER);
    path.closePath();
  } else path.arc(0, 0, RADIUS, 0, Math.PI * 2);
  return path;
}

function marker(fill: string, edge: string, pointing: boolean, ring: boolean): ImageData {
  const pen = canvas();
  const path = outline(pointing);
  pen.lineJoin = "round";
  pen.shadowColor = "#0007";
  pen.shadowBlur = 12;
  pen.shadowOffsetY = 3;
  pen.strokeStyle = edge;
  pen.lineWidth = 3.6;
  pen.stroke(path);
  pen.shadowColor = "transparent";
  pen.fillStyle = fill;
  pen.fill(path);
  const shine = pen.createLinearGradient(0, -RADIUS, 0, RADIUS * 0.2);
  shine.addColorStop(0, "#ffffff2e");
  shine.addColorStop(1, "#ffffff00");
  pen.fillStyle = shine;
  pen.fill(path);
  if (ring) {
    pen.beginPath();
    pen.arc(0, 0, RADIUS - 2.4, 0, Math.PI * 2);
    pen.strokeStyle = "#ffffff99";
    pen.lineWidth = 1.2;
    pen.stroke();
  }
  return picture(pen);
}

export function markerPictures(theme: MapTheme): Map<string, ImageData> {
  const { tones, ring } = PALETTES[theme];
  const pictures = new Map<string, ImageData>();
  for (const [tone, [fill]] of Object.entries(tones)) {
    const train = tone.startsWith("line");
    for (const pointing of [true, false]) {
      pictures.set(iconName(tone as Tone, pointing, train), marker(fill, ring, pointing, train));
    }
  }
  return pictures;
}
