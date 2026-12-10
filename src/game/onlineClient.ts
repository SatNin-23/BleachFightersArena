export type OnlineRole = 'host' | 'guest' | 'spectator';

export interface OnlineLobbyState {
  connected: boolean;
  code: string | null;
  role: OnlineRole | null;
  opponentJoined: boolean;
  queued: boolean;
  p1Id: string;
  p2Id: string;
  p1Handle: string;
  p2Handle: string;
  stageId: string;
  p1Ready: boolean;
  p2Ready: boolean;
  spectators: number;
  error: string | null;
}

export interface OnlineHandlers {
  onLobbyChange: (state: OnlineLobbyState) => void;
  onStageSelect: (payload: { p1Id: string; p2Id: string; stageId: string }) => void;
  onCharSelect: () => void;
  onStartMatch: (payload: { p1Id: string; p2Id: string; stageId: string; seed: number }) => void;
  onRemoteInput: (side: 0 | 1, input: number, frame: number) => void;
  onStateSync: (snapshot: unknown) => void;
  onPeerLeft: (role: string) => void;
}

export class OnlineClient {
  private ws: WebSocket | null = null;
  private handlers: OnlineHandlers;
  public state: OnlineLobbyState = {
    connected: false,
    code: null,
    role: null,
    opponentJoined: false,
    queued: false,
    p1Id: 'ichigo',
    p2Id: 'ulquiorra',
    p1Handle: 'Player 1',
    p2Handle: 'Player 2',
    stageId: 'seireitei',
    p1Ready: false,
    p2Ready: false,
    spectators: 0,
    error: null,
  };

  constructor(handlers: OnlineHandlers) {
    this.handlers = handlers;
  }

  private emit() {
    this.handlers.onLobbyChange({ ...this.state });
  }

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.state.connected = true;
        this.state.error = null;
        this.emit();
        resolve();
      };

      ws.onerror = () => {
        this.state.error = 'Connection failed';
        this.emit();
        reject(new Error('WebSocket error'));
      };

      ws.onclose = () => {
        this.state.connected = false;
        this.emit();
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        const type = String(msg.type || '');
        if (type === 'room:created') {
          this.state.code = String(msg.code);
          this.state.role = 'host';
          this.state.opponentJoined = false;
          this.state.queued = false;
          if (typeof msg.p1Handle === 'string') this.state.p1Handle = msg.p1Handle;
          this.state.p2Handle = 'Player 2';
          this.state.error = null;
          this.emit();
        } else if (type === 'room:joined') {
          this.state.code = String(msg.code);
          this.state.role = msg.role as OnlineRole;
          this.state.opponentJoined = true;
          this.state.queued = false;
          this.state.p1Id = String(msg.p1Id || 'ichigo');
          this.state.p2Id = String(msg.p2Id || 'ulquiorra');
          if (typeof msg.p1Handle === 'string') this.state.p1Handle = msg.p1Handle;
          if (typeof msg.p2Handle === 'string') this.state.p2Handle = msg.p2Handle;
          this.state.stageId = String(msg.stageId || 'seireitei');
          this.state.error = null;
          this.emit();
          if (msg.inMatch && msg.role === 'spectator') {
            this.handlers.onStartMatch({
              p1Id: this.state.p1Id,
              p2Id: this.state.p2Id,
              stageId: this.state.stageId,
              seed: Number(msg.seed) || 1337,
            });
          }
        } else if (type === 'room:opponentJoined') {
          this.state.opponentJoined = true;
          if (typeof msg.p1Handle === 'string') this.state.p1Handle = msg.p1Handle;
          if (typeof msg.p2Handle === 'string') this.state.p2Handle = msg.p2Handle;
          this.emit();
        } else if (type === 'room:queued') {
          this.state.queued = true;
          this.state.error = null;
          this.emit();
        } else if (type === 'room:matched') {
          this.state.code = String(msg.code);
          this.state.role = msg.role as OnlineRole;
          this.state.opponentJoined = true;
          this.state.queued = false;
          if (typeof msg.p1Handle === 'string') this.state.p1Handle = msg.p1Handle;
          if (typeof msg.p2Handle === 'string') this.state.p2Handle = msg.p2Handle;
          this.state.error = null;
          this.emit();
        } else if (type === 'room:lobbyState') {
          this.state.p1Id = String(msg.p1Id || this.state.p1Id);
          this.state.p2Id = String(msg.p2Id || this.state.p2Id);
          if (typeof msg.p1Handle === 'string') this.state.p1Handle = msg.p1Handle;
          if (typeof msg.p2Handle === 'string') this.state.p2Handle = msg.p2Handle;
          this.state.stageId = String(msg.stageId || this.state.stageId);
          this.state.p1Ready = Boolean(msg.p1Ready);
          this.state.p2Ready = Boolean(msg.p2Ready);
          this.emit();
        } else if (type === 'room:stageSelect') {
          this.state.p1Id = String(msg.p1Id || this.state.p1Id);
          this.state.p2Id = String(msg.p2Id || this.state.p2Id);
          this.state.stageId = String(msg.stageId || this.state.stageId);
          this.emit();
          this.handlers.onStageSelect({
            p1Id: this.state.p1Id,
            p2Id: this.state.p2Id,
            stageId: this.state.stageId,
          });
        } else if (type === 'room:charSelect') {
          this.state.p1Ready = false;
          this.state.p2Ready = false;
          this.emit();
          this.handlers.onCharSelect();
        } else if (type === 'room:startMatch') {
          this.handlers.onStartMatch({
            p1Id: String(msg.p1Id),
            p2Id: String(msg.p2Id),
            stageId: String(msg.stageId),
            seed: Number(msg.seed) || 1337,
          });
        } else if (type === 'room:input') {
          this.handlers.onRemoteInput(
            (Number(msg.side) === 0 ? 0 : 1),
            Number(msg.input) || 0,
            Number(msg.frame) || 0
          );
        } else if (type === 'room:sync') {
          this.handlers.onStateSync(msg.snapshot);
        } else if (type === 'room:spectators') {
          this.state.spectators = Number(msg.count) || 0;
          this.emit();
        } else if (type === 'room:peerLeft') {
          this.state.opponentJoined = false;
          this.state.p1Ready = false;
          this.state.p2Ready = false;
          this.emit();
          this.handlers.onPeerLeft(String(msg.role));
        } else if (type === 'room:error') {
          this.state.error = String(msg.error || 'Error');
          this.emit();
        }
      };
    });
  }

  private send(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async createRoom(handle?: string) {
    await this.connect();
    this.send({ type: 'room:create', handle });
  }

  async joinRoom(code: string, handle?: string) {
    await this.connect();
    this.send({ type: 'room:join', code: code.trim().toUpperCase(), handle });
  }

  async quickMatch(handle?: string) {
    await this.connect();
    this.send({ type: 'room:quickmatch', handle });
  }

  updatePick(data: { fighterId?: string; stageId?: string; ready?: boolean }) {
    this.send({ type: 'room:pick', ...data });
  }

  confirmStage(stageId: string) {
    this.send({ type: 'room:confirmStage', stageId });
  }

  backToCharSelect() {
    this.send({ type: 'room:backToCharSelect' });
  }

  sendInput(input: number, frame: number) {
    this.send({ type: 'room:input', input, frame });
  }

  sendSync(snapshot: unknown) {
    this.send({ type: 'room:sync', snapshot });
  }

  requestRematch() {
    this.send({ type: 'room:rematch' });
  }

  leave() {
    this.send({ type: 'room:leave' });
    this.state = {
      connected: this.state.connected,
      code: null,
      role: null,
      opponentJoined: false,
      queued: false,
      p1Id: 'ichigo',
      p2Id: 'ulquiorra',
      p1Handle: 'Player 1',
      p2Handle: 'Player 2',
      stageId: 'seireitei',
      p1Ready: false,
      p2Ready: false,
      spectators: 0,
      error: null,
    };
    this.emit();
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
