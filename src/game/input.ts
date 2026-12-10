import { INPUT, KeyboardLayout } from './types';

export class InputManager {
  private keys = new Set<string>();
  private layout: KeyboardLayout = 'qwerty';

  constructor() {
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onBlur = this.onBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  setLayout(layout: KeyboardLayout) {
    this.layout = layout;
  }

  private onKeyDown(e: KeyboardEvent) {
    // Allow typing inside online room-code input if focused
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);
  }

  private onKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private onBlur() {
    this.keys.clear();
  }

  private pollGamepad(padIndex: number): number {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[padIndex];
    if (!pad) return 0;
    let bits = 0;
    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    if (ax < -0.4 || pad.buttons[14]?.pressed) bits |= INPUT.LEFT;
    if (ax > 0.4 || pad.buttons[15]?.pressed) bits |= INPUT.RIGHT;
    if (ay < -0.45 || pad.buttons[12]?.pressed) bits |= INPUT.UP;
    if (ay > 0.45 || pad.buttons[13]?.pressed) bits |= INPUT.DOWN;
    if (pad.buttons[2]?.pressed) bits |= INPUT.A; // X / Square
    if (pad.buttons[3]?.pressed) bits |= INPUT.B; // Y / Triangle
    if (pad.buttons[1]?.pressed) bits |= INPUT.C; // B / Circle
    if (pad.buttons[0]?.pressed) bits |= INPUT.P; // A / Cross
    if (pad.buttons[4]?.pressed || pad.buttons[6]?.pressed) bits |= INPUT.U; // LB / LT
    if (pad.buttons[5]?.pressed || pad.buttons[7]?.pressed) bits |= INPUT.M; // RB / RT
    return bits;
  }

  // Exact One Piexel P1 bindings: WASD (or ZQSD) + C, V, B, F, G, H
  pollP1(allowArrowsForP1 = false): number {
    let bits = this.pollGamepad(0);
    const upKey = this.layout === 'azerty' ? 'KeyW' : 'KeyW';
    // Note: KeyboardEvent.code is physical position! KeyW is W on QWERTY and Z on AZERTY,
    // KeyA is A on QWERTY and Q on AZERTY — so physical codes work seamlessly on both layouts!
    void upKey;
    if (this.keys.has('KeyA') || (allowArrowsForP1 && this.keys.has('ArrowLeft'))) bits |= INPUT.LEFT;
    if (this.keys.has('KeyD') || (allowArrowsForP1 && this.keys.has('ArrowRight'))) bits |= INPUT.RIGHT;
    if (this.keys.has('KeyW') || (allowArrowsForP1 && this.keys.has('ArrowUp'))) bits |= INPUT.UP;
    if (this.keys.has('KeyS') || (allowArrowsForP1 && this.keys.has('ArrowDown'))) bits |= INPUT.DOWN;
    if (this.keys.has('KeyC')) bits |= INPUT.A;
    if (this.keys.has('KeyV')) bits |= INPUT.B;
    if (this.keys.has('KeyB')) bits |= INPUT.C;
    if (this.keys.has('KeyF')) bits |= INPUT.P;
    if (this.keys.has('KeyG')) bits |= INPUT.U;
    if (this.keys.has('KeyH')) bits |= INPUT.M;
    return bits;
  }

  // Exact One Piexel P2 bindings: Arrow Keys + J, K, L, U, I, O
  pollP2(): number {
    let bits = this.pollGamepad(1);
    if (this.keys.has('ArrowLeft')) bits |= INPUT.LEFT;
    if (this.keys.has('ArrowRight')) bits |= INPUT.RIGHT;
    if (this.keys.has('ArrowUp')) bits |= INPUT.UP;
    if (this.keys.has('ArrowDown')) bits |= INPUT.DOWN;
    if (this.keys.has('KeyJ')) bits |= INPUT.A;
    if (this.keys.has('KeyK')) bits |= INPUT.B;
    if (this.keys.has('KeyL')) bits |= INPUT.C;
    if (this.keys.has('KeyU')) bits |= INPUT.P;
    if (this.keys.has('KeyI')) bits |= INPUT.U;
    if (this.keys.has('KeyO')) bits |= INPUT.M;
    return bits;
  }
}
