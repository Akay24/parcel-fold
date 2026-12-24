import { addAmbientBackdrop, burstFX } from '../ui/GameFX';
import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';
import { GAME_CONSTANTS, GameState, PALETTE, SCENES } from '../config/constants';
import { platformAdapter } from '../platform';
import { saveManager } from '../storage/SaveManager';
import { formatScore, getTextResolution } from '../utils/helpers';

export class GameScene extends Phaser.Scene {
  private state: GameState = 'PLAYING';
  private gfx!: Phaser.GameObjects.Graphics;
  private hudText!: Phaser.GameObjects.Text;
  private flaps: Array<{ x: number; y: number; w: number; h: number; req: number; folded: boolean; label: string }> = [];
  private flapTexts: Phaser.GameObjects.Text[] = [];
  private level = 1; private score = 0; private step = 0; private status = 'TAP FLAPS IN ORDER 1 → 4';
  private transitioning = false;
  constructor() { super(SCENES.GAME); }
  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgDeep);
    addAmbientBackdrop(this, PALETTE.accent, 14);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.state === 'PLAYING') burstFX(this, p.x, p.y, PALETTE.accent, 12); });
    this.state = 'PLAYING'; this.level = 1; this.score = 0;
    this.gfx = this.add.graphics();
    this.hudText = this.add.text(20, 18, '', { fontFamily: GAME_CONSTANTS.MONO_FAMILY, fontSize: '14px', fontStyle: 'bold', color: PALETTE.accentCss }).setResolution(getTextResolution()).setDepth(5);
    const pBtn = this.add.text(this.scale.width - 22, 22, '⏸', { fontSize: '22px', color: '#f8fafc' }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(5);
    pBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => { e.stopPropagation(); this.pauseGame(); });
    this.loadBox();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.state !== 'PLAYING' || (p.x > this.scale.width - 70 && p.y < 70)) return;
      for (const f of this.flaps) {
        if (!f.folded && Math.abs(p.x - f.x) < f.w / 2 && Math.abs(p.y - f.y) < f.h / 2) { this.fold(f); break; }
      }
    });
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Escape' || e.code === 'KeyP') this.pauseGame(); else if (e.code === 'KeyR') this.loadBox(); };
    window.addEventListener('keydown', onKey); this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    platformAdapter.reportGameStart(); this.expose();
  }
  private loadBox(): void {
    this.transitioning = false;
    const cx = this.scale.width / 2; const cy = this.scale.height / 2 + 12; const s = 92;
    this.step = 0; this.status = `BOX ${this.level}/5 — FOLD 1 → 4`;
    const order = [[0, 1, 2, 3], [1, 3, 0, 2], [2, 0, 3, 1], [3, 2, 1, 0], [1, 2, 3, 0]][(this.level - 1) % 5];
    const dirs = [{ dx: 0, dy: -s }, { dx: s, dy: 0 }, { dx: 0, dy: s }, { dx: -s, dy: 0 }];
    this.flaps = dirs.map((d, i) => ({ x: cx + d.dx, y: cy + d.dy, w: s - 6, h: s - 6, req: order[i], folded: false, label: `${order[i] + 1}` }));
    this.render();
  }
  private fold(f: { req: number; folded: boolean }): void {
    if (this.transitioning) return;
    audioManager.unlock();
    if (f.req === this.step) {
      f.folded = true; this.step += 1; this.score += 40; audioManager.playClick();
      if (this.step >= 4) {
        this.level += 1;
        if (this.level > 5) {
          this.state = 'GAME_OVER';
          const isNewBest = saveManager.recordRun(this.score, this.score, 0);
          platformAdapter.reportScore(this.score);
          this.scene.launch(SCENES.GAME_OVER, { score: this.score, bestScore: saveManager.getBestScore(), isNewBest, label: 'ALL BOXES SEALED!' });
        } else {
          this.transitioning = true;
          this.time.delayedCall(280, () => this.loadBox());
        }
      }
    } else {
      audioManager.playCrash(); this.cameras.main.shake(120, 0.008);
      this.status = 'WRONG ORDER — RESETTING!'; this.loadBox();
    }
    this.render(); this.expose();
  }
  public pauseGame(): void { if (this.state !== 'PLAYING') return; this.state = 'PAUSED'; this.scene.pause(); this.scene.launch(SCENES.PAUSE); this.expose(); }
  public resumeFromPause(): void { if (this.state !== 'PAUSED') return; this.state = 'PLAYING'; this.scene.resume(); this.expose(); }
  private render(): void {
    const { width, height } = this.scale; const cx = width / 2; const cy = height / 2 + 12;
    const g = this.gfx; g.clear(); 
    g.fillStyle(0x78350f, 1).fillRoundedRect(cx - 46, cy - 46, 92, 92, 8).lineStyle(2, PALETTE.accentLight, 0.9).strokeRoundedRect(cx - 46, cy - 46, 92, 92, 8);
    this.flapTexts.forEach((t) => t.destroy());
    this.flapTexts = [];
    for (const f of this.flaps) {
      g.fillStyle(f.folded ? 0x292524 : PALETTE.accent, f.folded ? 0.5 : 1).fillRoundedRect(f.x - f.w / 2, f.y - f.h / 2, f.w, f.h, 10);
      if (!f.folded) g.lineStyle(2, PALETTE.accentLight, 0.85).strokeRoundedRect(f.x - f.w / 2, f.y - f.h / 2, f.w, f.h, 10);
      const t = this.add.text(f.x, f.y, f.folded ? '✓' : f.label, {
        fontFamily: GAME_CONSTANTS.FONT_FAMILY,
        fontSize: '30px',
        fontStyle: 'bold',
        color: f.folded ? '#a8a29e' : '#0b0f19',
      }).setOrigin(0.5).setResolution(getTextResolution()).setDepth(4);
      this.flapTexts.push(t);
    }
    this.hudText.setText(`${this.status} · SCORE ${formatScore(this.score)}`);
  }
  private expose(): void { (window as unknown as Record<string, unknown>).__PARCEL_FOLD__ = { state: this.state, score: this.score, level: this.level }; }
}

