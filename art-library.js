// Vector art library for KidPaint: Colors, Shapes, Stickers, Papers & Coloring Pages
(function () {
  // shades: 7 similar colors, light to dark, for the pop-up above the color bar
  const COLORS = [
    { id: 'red', label: 'Red', value: '#EF4444',
      shades: ['#FECACA', '#FCA5A5', '#F87171', '#FF6347', '#DC2626', '#B91C1C', '#7F1D1D'] },
    { id: 'orange', label: 'Orange', value: '#F97316',
      shades: ['#FED7AA', '#FDBA74', '#FB923C', '#EA580C', '#C2410C', '#9A3412', '#6C2710'] },
    { id: 'yellow', label: 'Yellow', value: '#FACC15',
      shades: ['#FEF9C3', '#FEF08A', '#FDE047', '#F5B301', '#CA8A04', '#A16207', '#713F12'] },
    { id: 'lime', label: 'Lime', value: '#84CC16',
      shades: ['#D9F99D', '#BEF264', '#A3E635', '#65A30D', '#4D7C0F', '#3F6212', '#1F3A06'] },
    { id: 'green', label: 'Green', value: '#22C55E',
      shades: ['#BBF7D0', '#86EFAC', '#4ADE80', '#16A34A', '#15803D', '#166534', '#0B3D20'] },
    { id: 'teal', label: 'Teal', value: '#14B8A6',
      shades: ['#99F6E4', '#5EEAD4', '#2DD4BF', '#0D9488', '#0F766E', '#115E59', '#0A3B38'] },
    { id: 'sky', label: 'Sky Blue', value: '#38BDF8',
      shades: ['#E0F2FE', '#BAE6FD', '#7DD3FC', '#0EA5E9', '#0284C7', '#0369A1', '#0C4A6E'] },
    { id: 'blue', label: 'Blue', value: '#3B82F6',
      shades: ['#BFDBFE', '#93C5FD', '#60A5FA', '#2563EB', '#1D4ED8', '#1E3A8A', '#172554'] },
    { id: 'purple', label: 'Purple', value: '#A855F7',
      shades: ['#E9D5FF', '#D8B4FE', '#C084FC', '#9333EA', '#7E22CE', '#5B1A94', '#3B0764'] },
    { id: 'pink', label: 'Pink', value: '#F472B6',
      shades: ['#FCE7F3', '#FBCFE8', '#F9A8D4', '#FF5FA2', '#EC4899', '#D14D8B', '#B03A73'] },
    { id: 'magenta', label: 'Berry', value: '#DB2777',
      shades: ['#F5A3C7', '#EE6FA8', '#E8488F', '#BE185D', '#9D174D', '#831843', '#500724'] },
    { id: 'brown', label: 'Brown', value: '#92400E',
      shades: ['#F5D0A9', '#E0AC69', '#C68642', '#A9612B', '#78350F', '#5C2E0E', '#3B1D0A'] },
    { id: 'black', label: 'Black', value: '#1F2937',
      shades: ['#E5E7EB', '#D1D5DB', '#9CA3AF', '#6B7280', '#4B5563', '#374151', '#000000'] },
    { id: 'white', label: 'White', value: '#FFFFFF',
      shades: ['#FFF7E0', '#FFE4E6', '#FFEDD5', '#ECFCCB', '#D1FAE5', '#DBEAFE', '#EDE9FE'] },
    { id: 'rainbow', label: 'Rainbow Magic', value: 'rainbow' },
  ];

  const PAPERS = [
    { id: 'cream', label: 'Warm Cream', color: '#FFFDF2' },
    { id: 'sky', label: 'Sky Blue', color: '#CFEFFF' },
    { id: 'night', label: 'Night Sky', color: '#1E293B' },
    { id: 'meadow', label: 'Meadow', color: '#DCFCE7' },
    { id: 'sunny', label: 'Sunny', color: '#FEF9C3' },
    { id: 'blossom', label: 'Pink Cloud', color: '#FCE7F3' },
  ];

  const SHAPES = [
    { id: 'circle', label: 'Circle' },
    { id: 'oval', label: 'Oval' },
    { id: 'square', label: 'Square' },
    { id: 'rect', label: 'Box' },
    { id: 'triangle', label: 'Triangle' },
    { id: 'star', label: 'Star' },
    { id: 'heart', label: 'Heart' },
    { id: 'diamond', label: 'Diamond' },
    { id: 'cloud', label: 'Cloud' },
    { id: 'sun', label: 'Sun' },
    { id: 'moon', label: 'Moon' },
    { id: 'arch', label: 'Half' },
  ];

  const STICKERS = [
    { id: 'smile', label: 'Happy' },
    { id: 'cat', label: 'Kitty' },
    { id: 'dog', label: 'Puppy' },
    { id: 'dino', label: 'Dino' },
    { id: 'rocket', label: 'Rocket' },
    { id: 'tree', label: 'Tree' },
    { id: 'flower', label: 'Flower' },
    { id: 'house', label: 'House' },
    { id: 'car', label: 'Car' },
    { id: 'butterfly', label: 'Bug' },
    { id: 'fish', label: 'Fish' },
    { id: 'rainbow', label: 'Rainbow' },
    { id: 'crown', label: 'Crown' },
    { id: 'cupcake', label: 'Cake' },
  ];

  const COLORING_PAGES = [
    { id: 'house', label: 'Happy House' },
    { id: 'flower', label: 'Big Flower' },
    { id: 'rocket', label: 'Space Rocket' },
    { id: 'dino', label: 'Friendly Dino' },
    { id: 'rainbow', label: 'Rainbow Sky' },
  ];

  function traceRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function traceShape(ctx, id, r) {
    ctx.beginPath();
    switch (id) {
      case 'circle':
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        break;
      case 'oval':
        ctx.ellipse(0, 0, r * 1.05, r * 0.72, 0, 0, Math.PI * 2);
        break;
      case 'square':
        traceRoundRect(ctx, -r * 0.82, -r * 0.82, r * 1.64, r * 1.64, r * 0.16);
        break;
      case 'rect':
        traceRoundRect(ctx, -r * 1.08, -r * 0.65, r * 2.16, r * 1.3, r * 0.15);
        break;
      case 'triangle':
        ctx.moveTo(0, -r * 0.95);
        ctx.lineTo(r * 0.98, r * 0.8);
        ctx.lineTo(-r * 0.98, r * 0.8);
        ctx.closePath();
        break;
      case 'diamond':
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.78, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.78, 0);
        ctx.closePath();
        break;
      case 'star': {
        const spikes = 5;
        const outer = r * 0.98;
        const inner = r * 0.46;
        for (let i = 0; i < spikes * 2; i++) {
          const rad = i % 2 === 0 ? outer : inner;
          const a = (i * Math.PI) / spikes - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        break;
      }
      case 'heart': {
        const s = r * 0.95;
        ctx.moveTo(0, s * 0.86);
        ctx.bezierCurveTo(-s * 1.15, s * 0.2, -s * 1.1, -s * 0.78, -s * 0.48, -s * 0.8);
        ctx.bezierCurveTo(-s * 0.15, -s * 0.82, 0, -s * 0.55, 0, -s * 0.42);
        ctx.bezierCurveTo(0, -s * 0.55, s * 0.15, -s * 0.82, s * 0.48, -s * 0.8);
        ctx.bezierCurveTo(s * 1.1, -s * 0.78, s * 1.15, s * 0.2, 0, s * 0.86);
        ctx.closePath();
        break;
      }
      case 'cloud':
        ctx.arc(-r * 0.48, r * 0.12, r * 0.4, Math.PI * 0.5, Math.PI * 1.45);
        ctx.arc(-r * 0.12, -r * 0.18, r * 0.48, Math.PI * 1.0, Math.PI * 1.88);
        ctx.arc(r * 0.45, -r * 0.02, r * 0.36, Math.PI * 1.25, Math.PI * 0.35);
        ctx.lineTo(r * 0.45, r * 0.52);
        ctx.lineTo(-r * 0.48, r * 0.52);
        ctx.closePath();
        break;
      case 'sun': {
        const rays = 10;
        const outer = r * 1.0;
        const inner = r * 0.66;
        for (let i = 0; i < rays * 2; i++) {
          const rad = i % 2 === 0 ? outer : inner;
          const a = (i * Math.PI) / rays - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        break;
      }
      case 'moon':
        ctx.arc(-r * 0.06, 0, r * 0.86, 0.38 * Math.PI, 1.62 * Math.PI, false);
        ctx.quadraticCurveTo(-r * 0.18, 0, -r * 0.06 + Math.cos(0.38 * Math.PI) * r * 0.86, Math.sin(0.38 * Math.PI) * r * 0.86);
        ctx.closePath();
        break;
      case 'arch':
        ctx.arc(0, r * 0.35, r * 0.9, Math.PI, 0, false);
        ctx.closePath();
        break;
      default:
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    }
  }

  function drawShape(ctx, id, x, y, size, color, filled = true, rotation = 0, sx = 1, sy = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const r = size / 2;
    // Stretch only the path, so the outline keeps an even thickness all the way round
    ctx.save();
    ctx.scale(sx, sy);
    traceShape(ctx, id, r);
    ctx.restore();
    const lineR = r * Math.min(sx, sy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (filled) {
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = Math.max(2.5, lineR * 0.08);
      ctx.strokeStyle = color.toLowerCase() === '#ffffff' ? '#94a3b8' : 'rgba(30,25,20,0.22)';
      ctx.stroke();
    } else {
      ctx.lineWidth = Math.max(4, lineR * 0.18);
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSticker(ctx, id, x, y, size, tintColor = '#FACC15', rotation = 0, sx = 1, sy = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const s = size / 100; // normalized around [-50..50]
    ctx.scale(s * sx, s * sy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2d231a';
    ctx.lineWidth = 4;

    switch (id) {
      case 'smile':
        ctx.fillStyle = tintColor === '#FFFFFF' ? '#FDE047' : '#FDE047';
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // cheeks
        ctx.fillStyle = '#FB7185';
        ctx.beginPath();
        ctx.arc(-23, 8, 7, 0, Math.PI * 2);
        ctx.arc(23, 8, 7, 0, Math.PI * 2);
        ctx.fill();
        // eyes
        ctx.fillStyle = '#2d231a';
        ctx.beginPath();
        ctx.arc(-15, -11, 5.5, 0, Math.PI * 2);
        ctx.arc(15, -11, 5.5, 0, Math.PI * 2);
        ctx.fill();
        // smile
        ctx.beginPath();
        ctx.arc(0, 2, 22, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        break;

      case 'cat':
        // ears
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.moveTo(-34, -8); ctx.lineTo(-36, -42); ctx.lineTo(-8, -28); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(34, -8); ctx.lineTo(36, -42); ctx.lineTo(8, -28); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // inner ears
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath(); ctx.moveTo(-29, -15); ctx.lineTo(-30, -33); ctx.lineTo(-15, -26); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(29, -15); ctx.lineTo(30, -33); ctx.lineTo(15, -26); ctx.closePath(); ctx.fill();
        // face
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath(); ctx.ellipse(0, 6, 38, 33, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // eyes & nose
        ctx.fillStyle = '#2d231a';
        ctx.beginPath(); ctx.arc(-14, 0, 5, 0, Math.PI * 2); ctx.arc(14, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FB7185';
        ctx.beginPath(); ctx.moveTo(-6, 9); ctx.lineTo(6, 9); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
        // whiskers
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-24, 9); ctx.lineTo(-44, 5);
        ctx.moveTo(-24, 15); ctx.lineTo(-44, 19);
        ctx.moveTo(24, 9); ctx.lineTo(44, 5);
        ctx.moveTo(24, 15); ctx.lineTo(44, 19);
        ctx.stroke();
        break;

      case 'dog':
        // floppy ears
        ctx.fillStyle = '#B45309';
        ctx.beginPath(); ctx.ellipse(-34, 6, 13, 27, 0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(34, 6, 13, 27, -0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // face
        ctx.fillStyle = '#D97706';
        ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // muzzle
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath(); ctx.ellipse(0, 15, 19, 14, 0, 0, Math.PI * 2); ctx.fill();
        // eyes
        ctx.fillStyle = '#2d231a';
        ctx.beginPath(); ctx.arc(-12, -6, 5.2, 0, Math.PI * 2); ctx.arc(12, -6, 5.2, 0, Math.PI * 2); ctx.fill();
        // nose
        ctx.beginPath(); ctx.ellipse(0, 8, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        // tongue
        ctx.fillStyle = '#FB7185';
        ctx.beginPath(); ctx.ellipse(0, 24, 6, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;

      case 'dino':
        // tail & body
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.moveTo(-44, 24);
        ctx.quadraticCurveTo(-28, 36, -6, 36);
        ctx.lineTo(18, 36);
        ctx.lineTo(18, 46);
        ctx.lineTo(6, 46);
        ctx.lineTo(6, 36);
        ctx.lineTo(-10, 36);
        ctx.lineTo(-10, 46);
        ctx.lineTo(-22, 46);
        ctx.lineTo(-22, 34);
        ctx.quadraticCurveTo(-38, 32, -44, 24);
        ctx.closePath();
        ctx.fill();
        // main silhouette
        ctx.beginPath();
        ctx.ellipse(-8, 16, 28, 22, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // neck + head
        ctx.beginPath();
        ctx.moveTo(8, 12);
        ctx.quadraticCurveTo(18, -18, 16, -34);
        ctx.lineTo(38, -34);
        ctx.quadraticCurveTo(46, -24, 34, -14);
        ctx.lineTo(24, -14);
        ctx.quadraticCurveTo(24, 8, 18, 24);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // belly spot
        ctx.fillStyle = '#BBF7D0';
        ctx.beginPath(); ctx.ellipse(-4, 22, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
        // eye & smile
        ctx.fillStyle = '#2d231a';
        ctx.beginPath(); ctx.arc(28, -26, 3.8, 0, Math.PI * 2); ctx.fill();
        // back spikes
        ctx.fillStyle = '#FACC15';
        [[-22, -4], [-10, -8], [2, -6]].forEach(([sx, sy]) => {
          ctx.beginPath(); ctx.arc(sx, sy, 6, Math.PI, 0); ctx.fill(); ctx.stroke();
        });
        break;

      case 'rocket':
        // flame
        ctx.fillStyle = '#F97316';
        ctx.beginPath(); ctx.moveTo(-12, 24); ctx.lineTo(0, 48); ctx.lineTo(12, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.moveTo(-6, 24); ctx.lineTo(0, 40); ctx.lineTo(6, 24); ctx.closePath(); ctx.fill();
        // fins
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(-34, 28); ctx.lineTo(-14, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(18, 4); ctx.lineTo(34, 28); ctx.lineTo(14, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
        // body
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(0, -46);
        ctx.quadraticCurveTo(22, -22, 18, 24);
        ctx.lineTo(-18, 24);
        ctx.quadraticCurveTo(-22, -22, 0, -46);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // nose cone
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.moveTo(0, -46);
        ctx.quadraticCurveTo(13, -30, 15, -20);
        ctx.lineTo(-15, -20);
        ctx.quadraticCurveTo(-13, -30, 0, -46);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // window
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;

      case 'tree':
        // trunk
        ctx.fillStyle = '#92400E';
        traceRoundRect(ctx, -11, 10, 22, 34, 5);
        ctx.fill(); ctx.stroke();
        // leafy top
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(-18, -4, 20, 0, Math.PI * 2);
        ctx.arc(18, -4, 20, 0, Math.PI * 2);
        ctx.arc(0, -24, 23, 0, Math.PI * 2);
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-18, -4, 20, Math.PI * 0.45, Math.PI * 1.45);
        ctx.arc(0, -24, 23, Math.PI * 0.9, Math.PI * 2.1);
        ctx.arc(18, -4, 20, Math.PI * 1.55, Math.PI * 0.55);
        ctx.closePath();
        ctx.stroke();
        // apples
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.arc(-12, -8, 5, 0, Math.PI * 2); ctx.arc(14, -2, 5, 0, Math.PI * 2); ctx.arc(2, -26, 5, 0, Math.PI * 2); ctx.fill();
        break;

      case 'flower':
        // stem
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#16A34A';
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 44); ctx.stroke();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#2d231a';
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath(); ctx.ellipse(16, 30, 14, 7, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // petals
        ctx.fillStyle = tintColor === '#FFFFFF' ? '#F472B6' : tintColor;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 20, -10 + Math.sin(a) * 20, 14, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        // center
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.arc(0, -10, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;

      case 'house':
        // base
        ctx.fillStyle = '#FEF08A';
        traceRoundRect(ctx, -32, -4, 64, 46, 5);
        ctx.fill(); ctx.stroke();
        // roof
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.moveTo(-42, -2); ctx.lineTo(0, -40); ctx.lineTo(42, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
        // door
        ctx.fillStyle = '#92400E';
        traceRoundRect(ctx, -10, 14, 20, 28, 4);
        ctx.fill(); ctx.stroke();
        // windows
        ctx.fillStyle = '#7DD3FC';
        traceRoundRect(ctx, -26, 6, 12, 12, 2); ctx.fill(); ctx.stroke();
        traceRoundRect(ctx, 14, 6, 12, 12, 2); ctx.fill(); ctx.stroke();
        break;

      case 'car':
        // body
        ctx.fillStyle = tintColor === '#FFFFFF' ? '#3B82F6' : tintColor;
        ctx.beginPath();
        ctx.moveTo(-44, 20);
        ctx.lineTo(-44, 2);
        ctx.lineTo(-26, -2);
        ctx.lineTo(-14, -22);
        ctx.lineTo(18, -22);
        ctx.lineTo(28, -2);
        ctx.lineTo(44, 4);
        ctx.lineTo(44, 20);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // windows
        ctx.fillStyle = '#BAE6FD';
        ctx.beginPath(); ctx.moveTo(-11, -16); ctx.lineTo(14, -16); ctx.lineTo(21, -2); ctx.lineTo(-19, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
        // wheels
        [-24, 24].forEach((wx) => {
          ctx.fillStyle = '#1F2937';
          ctx.beginPath(); ctx.arc(wx, 22, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#E5E7EB';
          ctx.beginPath(); ctx.arc(wx, 22, 5, 0, Math.PI * 2); ctx.fill();
        });
        break;

      case 'butterfly':
        ctx.fillStyle = tintColor === '#FFFFFF' ? '#A855F7' : tintColor;
        ctx.beginPath(); ctx.ellipse(-20, -12, 20, 16, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(20, -12, 20, 16, 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F472B6';
        ctx.beginPath(); ctx.ellipse(-16, 14, 15, 13, 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(16, 14, 15, 13, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2d231a';
        ctx.beginPath(); ctx.ellipse(0, 2, 7, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-3, -22); ctx.quadraticCurveTo(-14, -40, -20, -34); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3, -22); ctx.quadraticCurveTo(14, -40, 20, -34); ctx.stroke();
        break;

      case 'fish':
        ctx.fillStyle = '#FB923C';
        ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(44, -20); ctx.lineTo(44, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = tintColor === '#FFFFFF' ? '#38BDF8' : tintColor;
        ctx.beginPath(); ctx.ellipse(-6, 0, 32, 23, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(-20, -6, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1F2937';
        ctx.beginPath(); ctx.arc(-22, -6, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-14, 8, 8, 0.2 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        break;

      case 'rainbow': {
        const bands = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
        bands.forEach((c, idx) => {
          ctx.beginPath();
          ctx.arc(0, 22, 42 - idx * 5.2, Math.PI, 0);
          ctx.strokeStyle = c;
          ctx.lineWidth = 6.2;
          ctx.stroke();
        });
        // cute clouds
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 3;
        [-34, 34].forEach((cx) => {
          ctx.beginPath(); ctx.arc(cx, 22, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        break;
      }

      case 'crown':
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(-36, 26);
        ctx.lineTo(-42, -18);
        ctx.lineTo(-16, 4);
        ctx.lineTo(0, -28);
        ctx.lineTo(16, 4);
        ctx.lineTo(42, -18);
        ctx.lineTo(36, 26);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.arc(0, 12, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3B82F6';
        ctx.beginPath(); ctx.arc(-20, 14, 5, 0, Math.PI * 2); ctx.arc(20, 14, 5, 0, Math.PI * 2); ctx.fill();
        break;

      case 'cupcake':
        // wrapper
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.moveTo(-26, 6); ctx.lineTo(-18, 40); ctx.lineTo(18, 40); ctx.lineTo(26, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        // frosting
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath();
        ctx.arc(-16, 2, 16, 0, Math.PI * 2);
        ctx.arc(16, 2, 16, 0, Math.PI * 2);
        ctx.arc(0, -10, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-16, 2, 16, Math.PI * 0.5, Math.PI * 1.45);
        ctx.arc(0, -10, 20, Math.PI * 1.0, Math.PI * 2.0);
        ctx.arc(16, 2, 16, Math.PI * 1.55, Math.PI * 0.5);
        ctx.closePath();
        ctx.stroke();
        // cherry
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.arc(0, -34, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;

      default:
        ctx.fillStyle = tintColor;
        ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  // Coloring page outlines drawn in bold dark ink on white paper
  // so Flood Fill Bucket fills cleanly inside every shape!
  function drawColoringPage(ctx, id, w, h) {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Scale coordinate system relative to 1200x800
    ctx.scale(w / 1200, h / 800);
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = '#FFFFFF';

    if (id === 'house') {
      // Ground hill line
      ctx.beginPath(); ctx.moveTo(-10, 620); ctx.quadraticCurveTo(320, 560, 640, 610); ctx.quadraticCurveTo(960, 650, 1210, 595); ctx.lineTo(1210, 810); ctx.lineTo(-10, 810); ctx.closePath(); ctx.stroke();
      // Sun
      ctx.beginPath(); ctx.arc(1000, 140, 68, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.moveTo(1000 + Math.cos(a) * 86, 140 + Math.sin(a) * 86); ctx.lineTo(1000 + Math.cos(a) * 114, 140 + Math.sin(a) * 114); ctx.stroke();
      }
      // Clouds
      drawOutlineCloud(ctx, 210, 145, 1.0);
      drawOutlineCloud(ctx, 560, 125, 0.8);
      // House body
      ctx.beginPath(); ctx.rect(410, 360, 380, 270); ctx.fill(); ctx.stroke();
      // Roof
      ctx.beginPath(); ctx.moveTo(355, 365); ctx.lineTo(600, 180); ctx.lineTo(845, 365); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Chimney
      ctx.beginPath(); ctx.rect(710, 200, 54, 105); ctx.fill(); ctx.stroke();
      // Door
      ctx.beginPath(); ctx.rect(555, 480, 90, 150); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(625, 558, 9, 0, Math.PI * 2); ctx.stroke();
      // Windows
      ctx.beginPath(); ctx.rect(448, 412, 76, 76); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.rect(676, 412, 76, 76); ctx.fill(); ctx.stroke();
      // Tree on left
      ctx.beginPath(); ctx.rect(175, 460, 48, 155); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(199, 390, 92, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Path
      ctx.beginPath(); ctx.moveTo(560, 630); ctx.quadraticCurveTo(510, 720, 450, 810); ctx.moveTo(640, 630); ctx.quadraticCurveTo(700, 720, 770, 810); ctx.stroke();
    } else if (id === 'flower') {
      // Grass strip
      ctx.beginPath(); ctx.moveTo(-10, 650); ctx.quadraticCurveTo(300, 600, 600, 645); ctx.quadraticCurveTo(900, 680, 1210, 625); ctx.stroke();
      // Sun
      ctx.beginPath(); ctx.arc(185, 135, 65, 0, Math.PI * 2); ctx.stroke();
      // Stem
      ctx.beginPath(); ctx.rect(578, 370, 44, 290); ctx.fill(); ctx.stroke();
      // Leaves
      ctx.beginPath(); ctx.ellipse(485, 520, 92, 42, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(715, 550, 92, 42, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Petals
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.arc(600 + Math.cos(a) * 140, 290 + Math.sin(a) * 140, 72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // Face center
      ctx.beginPath(); ctx.arc(600, 290, 96, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(568, 270, 10, 0, Math.PI * 2); ctx.arc(632, 270, 10, 0, Math.PI * 2); ctx.fillStyle = '#1F2937'; ctx.fill(); ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(600, 296, 42, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
      // Small clouds
      drawOutlineCloud(ctx, 970, 165, 0.95);
    } else if (id === 'rocket') {
      // Planet top-left
      ctx.beginPath(); ctx.arc(210, 185, 82, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(210, 185, 145, 28, -0.32, 0, Math.PI * 2); ctx.stroke();
      // Crescent moon top-right
      ctx.save(); ctx.translate(985, 175); traceShape(ctx, 'moon', 88); ctx.stroke(); ctx.restore();
      // Stars
      [[380, 120, 32], [820, 130, 36], [190, 480, 34], [990, 500, 38], [310, 650, 28], [890, 660, 28]].forEach(([sx, sy, sr]) => {
        ctx.save(); ctx.translate(sx, sy); traceShape(ctx, 'star', sr); ctx.stroke(); ctx.restore();
      });
      // Rocket body
      ctx.save();
      ctx.translate(600, 395);
      // Flame
      ctx.beginPath(); ctx.moveTo(-56, 155); ctx.lineTo(0, 295); ctx.lineTo(56, 155); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Fins
      ctx.beginPath(); ctx.moveTo(-90, 35); ctx.lineTo(-185, 195); ctx.lineTo(-76, 155); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(90, 35); ctx.lineTo(185, 195); ctx.lineTo(76, 155); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Hull
      ctx.beginPath(); ctx.moveTo(0, -255); ctx.quadraticCurveTo(118, -110, 92, 155); ctx.lineTo(-92, 155); ctx.quadraticCurveTo(-118, -110, 0, -255); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Nose line
      ctx.beginPath(); ctx.moveTo(-70, -115); ctx.lineTo(70, -115); ctx.stroke();
      // Porthole
      ctx.beginPath(); ctx.arc(0, -10, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (id === 'dino') {
      // Hills
      ctx.beginPath(); ctx.moveTo(-10, 610); ctx.quadraticCurveTo(280, 520, 620, 600); ctx.quadraticCurveTo(960, 660, 1210, 560); ctx.stroke();
      // Sun & clouds
      ctx.beginPath(); ctx.arc(175, 130, 62, 0, Math.PI * 2); ctx.stroke();
      drawOutlineCloud(ctx, 480, 130, 0.9);
      drawOutlineCloud(ctx, 970, 165, 1.0);
      // Dino body
      ctx.beginPath(); ctx.ellipse(520, 460, 210, 145, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Tail
      ctx.beginPath(); ctx.moveTo(335, 420); ctx.quadraticCurveTo(180, 420, 110, 535); ctx.quadraticCurveTo(230, 540, 355, 530); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Legs
      ctx.beginPath(); ctx.rect(400, 575, 72, 125); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.rect(565, 575, 72, 125); ctx.fill(); ctx.stroke();
      // Neck & head
      ctx.beginPath(); ctx.moveTo(645, 405); ctx.quadraticCurveTo(720, 275, 745, 225); ctx.lineTo(860, 225); ctx.quadraticCurveTo(925, 255, 860, 315); ctx.lineTo(790, 315); ctx.quadraticCurveTo(765, 410, 710, 475); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Eye
      ctx.fillStyle = '#1F2937'; ctx.beginPath(); ctx.arc(825, 260, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#FFFFFF';
      // Smile
      ctx.beginPath(); ctx.arc(845, 285, 24, 0.2 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      // Spots
      [[440, 420, 28], [540, 400, 34], [520, 505, 24]].forEach(([dx, dy, dr]) => {
        ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.stroke();
      });
    } else if (id === 'rainbow') {
      // Rainbow bands
      const radii = [500, 440, 380, 320, 260, 200, 140];
      radii.forEach((rad) => {
        ctx.beginPath();
        ctx.arc(600, 620, rad, Math.PI, 0);
        ctx.stroke();
      });
      // Base line
      ctx.beginPath(); ctx.moveTo(95, 620); ctx.lineTo(1105, 620); ctx.stroke();
      // Clouds
      drawOutlineCloud(ctx, 185, 610, 1.35);
      drawOutlineCloud(ctx, 1015, 610, 1.35);
      // Sun peeking top-right
      ctx.beginPath(); ctx.arc(1030, 155, 68, 0, Math.PI * 2); ctx.stroke();
      // Small heart top-left
      ctx.save(); ctx.translate(185, 165); traceShape(ctx, 'heart', 55); ctx.stroke(); ctx.restore();
    }

    ctx.restore();
  }

  function drawOutlineCloud(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(-58, 14, 42, Math.PI * 0.5, Math.PI * 1.48);
    ctx.arc(-10, -24, 52, Math.PI * 0.96, Math.PI * 1.9);
    ctx.arc(54, 0, 40, Math.PI * 1.25, Math.PI * 0.5);
    ctx.lineTo(-58, 56);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function makeIconCanvas(drawFn, width = 56, height = 40) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    drawFn(ctx, width, height);
    return c;
  }

  window.KidArt = {
    COLORS,
    PAPERS,
    SHAPES,
    STICKERS,
    COLORING_PAGES,
    drawShape,
    drawSticker,
    drawColoringPage,
    makeIconCanvas,
  };
})();
