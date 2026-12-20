/**
 * Draws a filled dot (circle) on the provided canvas context at the given coordinates and radius.
 *
 * @param {CanvasRenderingContext2D} ctx - The rendering context of the canvas.
 * @param {number} x - The x-coordinate of the center of the dot.
 * @param {number} y - The y-coordinate of the center of the dot.
 * @param {number} [radius=2] - The radius of the dot. Defaults to 2 if not provided.
 * @param {string} [color="black"] - The color of the dot. Defaults to "black" if not provided.
 */
export const drawDot = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number = 2,
  color: string = "black"
) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
};

/**
 * Draws a straight line between two points on the canvas.
 *
 * @param {CanvasRenderingContext2D} ctx - The rendering context of the canvas.
 * @param {number} x1 - The starting x-coordinate of the line.
 * @param {number} y1 - The starting y-coordinate of the line.
 * @param {number} x2 - The ending x-coordinate of the line.
 * @param {number} y2 - The ending y-coordinate of the line.
 * @param {number} [width=1] - The width of the line. Defaults to 1 if not provided.
 * @param {string} [color="black"] - The color of the line. Defaults to "black" if not provided.
 */
export const drawLine = (
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number = 1,
  color: string = "black"
) => {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
};
