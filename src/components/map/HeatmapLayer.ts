import L from 'leaflet';

/**
 * Lightweight native Leaflet Canvas Heatmap Layer (zero external UMD dependencies).
 * Renders smooth Gaussian radial density kernels colorized with a standard GIS thermal ramp.
 */
export class CanvasHeatmapLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null;
  private points: [number, number, number][] = [];
  private radius = 34;

  constructor(points: [number, number, number][] = [], radius = 34) {
    super();
    this.points = points;
    this.radius = radius;
  }

  setPoints(points: [number, number, number][]) {
    this.points = points;
    this.redraw();
  }

  onAdd(map: L.Map): this {
    this._map = map;
    const canvas = L.DomUtil.create('canvas', 'leaflet-heatmap-layer leaflet-layer');
    canvas.style.position = 'absolute';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '250';
    this.canvas = canvas;

    map.getPanes().overlayPane.appendChild(canvas);
    map.on('moveend zoomend resize viewreset', this.redraw, this);
    this.redraw();
    return this;
  }

  onRemove(map: L.Map): this {
    map.off('moveend zoomend resize viewreset', this.redraw, this);
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.canvas = null;
    return this;
  }

  private createColorPalette(): Uint8ClampedArray {
    const gradCanvas = document.createElement('canvas');
    gradCanvas.width = 256;
    gradCanvas.height = 1;
    const gctx = gradCanvas.getContext('2d');
    if (!gctx) return new Uint8ClampedArray(256 * 4);
    const grad = gctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.28, 'rgba(56, 189, 248, 0.55)');
    grad.addColorStop(0.55, 'rgba(14, 165, 233, 0.72)');
    grad.addColorStop(0.78, 'rgba(37, 99, 235, 0.85)');
    grad.addColorStop(1.0, 'rgba(79, 70, 229, 0.92)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 256, 1);
    return gctx.getImageData(0, 0, 256, 1).data;
  }

  redraw = () => {
    const map = this._map;
    const canvas = this.canvas;
    if (!map || !canvas) return;

    const size = map.getSize();
    if (size.x === 0 || size.y === 0) return;

    const topLeft = map.containerPointToLayerPoint([0, 0]);
    L.DomUtil.setPosition(canvas, topLeft);

    canvas.width = size.x;
    canvas.height = size.y;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size.x, size.y);

    if (this.points.length === 0) return;

    const zoom = map.getZoom();
    const r = Math.max(18, Math.min(48, this.radius * (zoom / 13)));

    // Draw grayscale alpha accumulation
    for (const [lat, lng, weight] of this.points) {
      const pt = map.latLngToContainerPoint([lat, lng]);
      if (pt.x < -r || pt.y < -r || pt.x > size.x + r || pt.y > size.y + r) continue;

      const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r);
      const alpha = Math.min(0.45, Math.max(0.14, 0.28 * weight));
      grad.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Colorize alpha channel using GIS thermal ramp
    const img = ctx.getImageData(0, 0, size.x, size.y);
    const data = img.data;
    const palette = this.createColorPalette();

    for (let i = 0; i < data.length; i += 4) {
      const alphaIdx = data[i + 3];
      if (alphaIdx > 0) {
        const pIdx = alphaIdx * 4;
        data[i] = palette[pIdx];
        data[i + 1] = palette[pIdx + 1];
        data[i + 2] = palette[pIdx + 2];
        data[i + 3] = Math.min(210, palette[pIdx + 3]);
      }
    }

    ctx.putImageData(img, 0, 0);
  };
}
