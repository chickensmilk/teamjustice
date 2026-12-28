// The sharper game (window.__TJ.hd = 2): the picture has twice as many pixels each way, but the game still
// measures the world in the same units as the first game. Three things make that work:
//   1. every camera zooms in by two, pinned at its top-left corner;
//   2. textures really are twice the size but tell Phaser the old size (see gfx/px.js);
//   3. repeating backdrops copy the full-size picture.
// Call hdSetup() once, before the Phaser game is made. It does nothing in the first game.
import Phaser from 'phaser';
import { HD } from './gfx/px.js';

export function hdSetup() {
  const S = HD.s;
  if (S === 1) return;
  const Cam = Phaser.Cameras.Scene2D.Camera.prototype, Base = Phaser.Cameras.Scene2D.BaseCamera.prototype;
  const half = (cam) => ({ x: cam.width / cam.zoomX / 2, y: cam.height / cam.zoomY / 2 });

  // every new camera: zoomed, with the zoom growing out of the top-left corner so that scroll stays "the left edge"
  const Mgr = Phaser.Cameras.Scene2D.CameraManager.prototype, add = Mgr.add;
  Mgr.add = function (...a) { const cam = add.apply(this, a); cam.setZoom(S).setOrigin(0, 0); return cam; };

  // Phaser's own sums assume the zoom grows out of the middle; put them right for a corner
  const follow = Cam.startFollow;
  Cam.startFollow = function (target, round, lx, ly, ox = 0, oy = 0) {
    const h = half(this);
    follow.call(this, target, round, lx, ly, ox + h.x, oy + h.y);
    this.scrollX = target.x - ox - h.x; this.scrollY = target.y - oy - h.y;
    return this;
  };
  const bounds = Base.setBounds;
  // (Phaser clamps as if the zoom grew out of the middle: the bounds move by half of what the zoom hides)
  Base.setBounds = function (x, y, w, h, center) { return bounds.call(this, x + (this.width - this.width / this.zoomX) / 2, y + (this.height - this.height / this.zoomY) / 2, w, h, center); };
  Base.centerOn = function (x, y) { const h = half(this); this.midPoint.set(x, y); this.scrollX = x - h.x; this.scrollY = y - h.y; if (this.useBounds) { this.scrollX = this.clampX(this.scrollX); this.scrollY = this.clampY(this.scrollY); } return this; };
  const pre = Cam.preRender;
  Cam.preRender = function () {
    // the smooth game: the picture slides by whole screen pixels (a quarter of a game unit), so tiles never show a seam.
    // The camera itself keeps its exact place: it is put back before Phaser moves it again.
    if (HD.smooth && this._exact && this.scrollX === this._exact.rx && this.scrollY === this._exact.ry) { this.scrollX = this._exact.x; this.scrollY = this._exact.y; }
    pre.call(this);
    if (HD.smooth) {
      const e = this._exact || (this._exact = {});
      e.x = this.scrollX; e.y = this.scrollY;
      e.rx = this.scrollX = Math.round(this.scrollX * S) / S; e.ry = this.scrollY = Math.round(this.scrollY * S) / S;
    }
    const h = half(this);
    this.worldView.x = this.scrollX; this.worldView.y = this.scrollY; // what the camera really shows
    this.midPoint.set(this.scrollX + h.x, this.scrollY + h.y);
  };

  // repeating backdrops: copy the picture at its real size
  Phaser.GameObjects.TileSprite.prototype.updateTileTexture = function () {
    if (!this.dirty || !this.renderer) return;
    const frame = this.displayFrame, src = frame.source, k = src.image.width / src.width; // 2 for a sharper texture
    const ctx = this.fillContext, canvas = this.fillCanvas;
    const fw = this.potWidth * k, fh = this.potHeight * k;
    canvas.width = fw; canvas.height = fh;
    ctx.imageSmoothingEnabled = HD.smooth;
    ctx.clearRect(0, 0, fw, fh);
    ctx.drawImage(src.image, frame.cutX * k, frame.cutY * k, frame.cutWidth * k, frame.cutHeight * k, 0, 0, fw, fh);
    this.fillPattern = this.renderer.canvasToTexture(canvas, this.fillPattern);
    this.updateCanvas();
    this.dirty = false;
  };
}
