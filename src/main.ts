import {
  Board,
  BoardContactPhase,
  BoardContactType,
  type BoardContact,
} from "@board.fun/web-sdk";

// brick-brake-bow — a minimal Board game loop.
//
// On a Board, the SDK delivers a full snapshot of every active contact each
// frame (~60fps): fingers and physical Pieces alike. This starter just draws
// them. In a desktop browser there is no Board hardware, so a small pointer
// fallback lets you preview the rendering.
//
// Docs: https://docs.dev.board.fun/

// Palette and sizes shared with the Board SDK samples.
const COLOR_FINGER = "rgba(0, 210, 255, 0.85)";
const COLOR_PIECE = "rgba(255, 107, 157, 0.85)";
const COLOR_TICK = "#ffffff";
const COLOR_HINT = "#99a6bf";
const RADIUS_FINGER = 20;
const RADIUS_PIECE = 84;

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;

function resize(): void {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

let contacts: ReadonlyArray<BoardContact> = [];

function draw(): void {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = COLOR_HINT;
  ctx.font = "28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(
    Board.isOnDevice
      ? "Touch the screen or place a Piece"
      : "Browser preview: move the pointer",
    canvas.width / 2,
    canvas.height / 2,
  );

  for (const c of contacts) {
    // The specific Piece is identified by glyphId (fingers are 0). Your game
    // owns the mapping from glyphId to whatever the Piece means in play.
    const isPiece = c.glyphId > 0;

    ctx.beginPath();
    ctx.arc(c.x, c.y, isPiece ? RADIUS_PIECE : RADIUS_FINGER, 0, Math.PI * 2);
    ctx.fillStyle = isPiece ? COLOR_PIECE : COLOR_FINGER;
    ctx.fill();

    if (isPiece) {
      // Orientation tick, from the center toward the Piece's facing. The SDK
      // reports orientation so that (cos θ, sin θ) points where the physical
      // Piece faces in Y-down screen space — draw it straight, no correction.
      const rad = (c.orientation * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(
        c.x + Math.cos(rad) * RADIUS_PIECE,
        c.y + Math.sin(rad) * RADIUS_PIECE,
      );
      ctx.strokeStyle = COLOR_TICK;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glyph-id label beside the disc.
      ctx.fillStyle = COLOR_TICK;
      ctx.font = "18px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`#${c.glyphId}`, c.x + RADIUS_PIECE + 6, c.y);
    }
  }
}
draw();

if (Board.isOnDevice) {
  // Contacts arrive as per-frame snapshots. To detect edges (tap-down,
  // piece-placed, piece-lifted), diff against the previous frame by
  // contactId — see the Input & Pieces guide.
  Board.input.subscribe((snapshot) => {
    contacts = snapshot;
    draw();
  });

  // Give the system pause menu something to show, and handle its results.
  // The OS opens the menu; your game decides what happens — on the quit
  // actions, save if you need to, then call Board.application.quit().
  Board.pause.setContext({
    gameName: "brick-brake-bow",
    offerSaveOption: false,
  });
  Board.pause.onResult((result) => {
    if (result.action === "quit" || result.action === "save_and_quit") {
      Board.application.quit();
    }
  });
} else {
  // Desktop preview: fake a finger contact from the pointer.
  window.addEventListener("pointermove", (e) => {
    contacts = [
      {
        contactId: 1,
        x: e.clientX,
        y: e.clientY,
        orientation: 0,
        type: BoardContactType.Finger,
        phase: BoardContactPhase.Moved,
        glyphId: 0,
        isTouched: e.buttons > 0,
      } as BoardContact,
    ];
    draw();
  });
  window.addEventListener("pointerleave", () => {
    contacts = [];
    draw();
  });
}
