// メモ：キャラクターシート。フォーム入力の保存とPNGの出力。画像データの保存とは別なので混同しない。

(() => {
  'use strict';

  const canvas = document.getElementById('sheetPreview');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const form = document.getElementById('characterForm');
  const input = document.getElementById('portraitInput');
  const feedback = document.getElementById('makerFeedback');
  const sharePrompt = document.getElementById('makerSharePrompt');

  const W = 1920;
  const H = 1080;
  const STORAGE_KEY = 'nyxq-character-draft-v3';
  const FALLBACK = '"Noto Sans JP","Yu Gothic","Hiragino Kaku Gothic ProN",sans-serif';
  const EN = '"Jost","Helvetica Neue",Arial,sans-serif';
  const HASHTAG = '#NYXQ_キャラクターシート';
  let sheetTheme = 'black';

  let portrait = null;
  let renderId = 0;
  let imageURL = null;
  let imageRequest = 0;

  const values = () => Object.fromEntries(
    [...form.elements]
      .filter(el => el.name && (el.type !== 'radio' || el.checked))
      .map(el => [el.name, el.value.trim()])
  );

  function sheetColor(color) {
    if (sheetTheme !== 'white' || !color) return color;
    if (/^#[0-9a-f]{3}$/i.test(color)) {
      const s = color.slice(1).split('').map(v => 255 - parseInt(v + v,16));
      return '#' + s.map(v => v.toString(16).padStart(2,'0')).join('');
    }
    if (/^#[0-9a-f]{6}$/i.test(color)) {
      const s = color.slice(1).match(/../g).map(v => 255 - parseInt(v,16));
      return '#' + s.map(v => v.toString(16).padStart(2,'0')).join('');
    }

    if (color.startsWith('rgba(255,255,255,')) return color.replace('rgba(255,255,255,','rgba(0,0,0,');
    return color;
  }

  function drawText(str, x, y, size = 30, color = '#fff', font = FALLBACK, weight = 300, align = 'left', raw = false, maxWidth = undefined) {
    ctx.fillStyle = raw ? color : sheetColor(color);
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = align;
    const value = String(str || '');
    if (maxWidth === undefined) ctx.fillText(value, x, y);
    else ctx.fillText(value, x, y, maxWidth);
    ctx.textAlign = 'left';
  }

  function line(x1, y1, x2, y2, color = '#484848', width = 2) {
    ctx.strokeStyle = sheetColor(color);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function rect(x, y, w, h, fill, stroke = null, width = 1) {
    if (fill) {
      ctx.fillStyle = sheetColor(fill);
      ctx.fillRect(x, y, w, h);
    }
    if (stroke) {
      ctx.strokeStyle = sheetColor(stroke);
      ctx.lineWidth = width;
      ctx.strokeRect(x, y, w, h);
    }
  }

  function wrap(text, width, maxLines) {
    const lines = [];
    const paragraphs = String(text || '').split(/\r?\n/);

    for (const paragraph of paragraphs) {
      if (!paragraph) {
        lines.push('');
        continue;
      }
      let current = '';
      for (const c of Array.from(paragraph)) {
        if (ctx.measureText(current + c).width > width && current) {
          lines.push(current);
          current = c;
        } else {
          current += c;
        }
      }
      if (current) lines.push(current);
    }

    if (lines.length > maxLines) {
      lines.length = maxLines;
      let last = lines[maxLines - 1];
      while (last && ctx.measureText(last + '…').width > width) last = Array.from(last).slice(0, -1).join('');
      lines[maxLines - 1] = `${last}…`;
    }

    return lines;
  }

  function multiline(text, x, y, width, { fontSize = 30, lineHeight = 50, maxLines = 6, color = '#ddd', weight = 300, font = FALLBACK } = {}) {
    ctx.font = `${weight} ${fontSize}px ${font}`;
    ctx.textBaseline = 'top';
    const lines = wrap(text, width, maxLines);
    lines.forEach((v, i) => drawText(v, x, y + i * lineHeight, fontSize, color, font, weight));
  }

  function fitText(text, maxWidth, maxSize = 92, minSize = 20, font = EN) {
    let size = maxSize;
    do {
      ctx.font = `300 ${size}px ${font}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    } while (size > minSize);
    return size;
  }

  function drawImageCover(img, x, y, w, h) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * scale;
    const ih = img.naturalHeight * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    ctx.restore();
  }

  function fieldBox(label, value, x, y, w, h, options = {}) {
    const val = value || '—';
    rect(x, y, w, h, options.fill || '#0f0f0f', options.stroke || '#2e2e2e');
    drawText(label, x + 18, y + 14, 16, '#8d8d8d', EN, 300);
    multiline(val, x + 18, y + 40, w - 36, {
      fontSize: options.fontSize || 23,
      lineHeight: options.lineHeight || 32,
      maxLines: options.maxLines || 2,
      color: '#f2f2f2',
      weight: 300,
      font: options.font || FALLBACK
    });
  }

  function draw() {
    const v = values();
    sheetTheme = v.sheetTheme === 'white' ? 'white' : 'black';
    const nameJa = v.nameJa || '名前未入力';
    const nameEn = (v.nameEn || 'UNNAMED').toUpperCase();

    ctx.clearRect(0, 0, W, H);

    rect(0, 0, W, H, '#050505');
    const grad = ctx.createRadialGradient(1530, 150, 0, 1530, 150, 800);
    grad.addColorStop(0, sheetTheme === 'white' ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.12)');
    grad.addColorStop(.4, sheetTheme === 'white' ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.04)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    for (let x = 0; x < W; x += 80) line(x, 0, x, H, 'rgba(255,255,255,.02)', 1);
    for (let y = 0; y < H; y += 80) line(0, y, W, y, 'rgba(255,255,255,.02)', 1);
    rect(48, 48, W - 96, H - 96, null, '#626262', 1.4);
    rect(64, 64, W - 128, H - 128, null, '#1f1f1f', 1);

    line(96, 160, 1824, 160, '#545454', 2);

    const PX = 100;
    const PY = 180;
    const PW = 560;
    const PH = 854;
    rect(PX, PY, PW, PH, '#0f0f0f', '#e4e4e4', 1.5);
    rect(PX + 14, PY + 14, PW - 28, PH - 28, '#151515', '#303030', 1);
    if (portrait && portrait.complete && portrait.naturalWidth) {
      drawImageCover(portrait, PX + 18, PY + 18, PW - 36, PH - 36);

      ctx.fillStyle = 'rgba(0,0,0,.65)';
      ctx.fillRect(PX + 18, PY + PH - 76, PW - 36, 58);
      drawText('IMAGE / PROVIDED BY CREATOR', PX + 36, PY + PH - 62, 18, '#fff', EN, 300, 'left', true);
    } else {
      drawText('NO IMAGE', PX + PW / 2, PY + 354, 64, '#616161', EN, 200, 'center');
      drawText('CHARACTER VISUAL WILL APPEAR HERE', PX + PW / 2, PY + 435, 18, '#8b8b8b', EN, 300, 'center');
    }
    drawText('01 / VISUAL RECORD', PX + 24, PY + 18, 18, '#dedede', EN, 300);

    const NX = 704;
    const NW = 1116;
    drawText('PERSONAL FILE', NX, 183, 16, '#999', EN, 300);
    const nameSize = fitText(nameJa, NW - 12, 66, 28, FALLBACK);
    drawText(nameJa, NX, 213, nameSize, '#fff', FALLBACK, 300, 'left', false, NW - 12);
    const enSize = fitText(nameEn, NW - 12, 27, 16, EN);
    drawText(nameEn, NX, 290, enSize, '#cfcfcf', EN, 200, 'left', false, NW - 12);
    line(NX, 330, NX + NW, 330, '#555', 1.5);

    fieldBox('AGE / 年齢', v.age, NX, 344, 255, 80, { fontSize: 23, maxLines: 1 });
    fieldBox('GENDER / 性別', v.gender, NX + 269, 344, 255, 80, { fontSize: 23, maxLines: 1 });
    fieldBox('SPECIES / 種族', v.species, NX + 538, 344, NW - 538, 80, { fontSize: 23, maxLines: 1 });

    fieldBox('AFFILIATION / 所属', v.affiliation, NX, 439, 551, 80, { fontSize: 22, maxLines: 1 });
    fieldBox('ROLE / 職業・役割', v.role, NX + 565, 439, 551, 80, { fontSize: 22, maxLines: 1 });

    rect(NX, 536, NW, 116, '#121212', '#555', 1);
    rect(NX, 536, 5, 116, '#eee');
    drawText('ひとこと / ONE-LINE PROFILE', NX + 18, 549, 16, '#bcbcbc', FALLBACK, 300);
    multiline(v.tagline || '—', NX + 18, 579, NW - 36, {
      fontSize: 22,
      lineHeight: 31,
      maxLines: 2,
      color: '#f5f5f5',
      weight: 300,
      font: FALLBACK
    });

    const NOTES_Y = 667;
    const NOTES_H = 367;
    rect(NX, NOTES_Y, NW, NOTES_H, '#0e0e0e', '#525252', 1);
    drawText('NOTES / 備考欄', NX + 20, NOTES_Y + 12, 18, '#bdbdbd', FALLBACK, 300);
    drawText('MAX / 420 CHARACTERS', NX + NW - 20, NOTES_Y + 15, 14, '#8f8f8f', EN, 300, 'right');
    line(NX + 20, NOTES_Y + 43, NX + NW - 20, NOTES_Y + 43, '#353535', 1);

    const notes = v.notes || '—';
    const maxLines = 13;
    let notesSize = 19;
    while (notesSize >= 16) {
      ctx.font = `300 ${notesSize}px ${FALLBACK}`;
      if (wrap(notes, NW - 48, 9999).length <= maxLines) break;
      notesSize -= 1;
    }
    multiline(notes, NX + 22, NOTES_Y + 53, NW - 44, {
      fontSize: notesSize,
      lineHeight: 23,
      maxLines,
      color: '#e9e9e9',
      weight: 300,
      font: FALLBACK
    });

    drawText(HASHTAG, W / 2, 1047, 19, '#bcbcbc', FALLBACK, 400, 'center');
  }

  function schedule() {
    cancelAnimationFrame(renderId);
    renderId = requestAnimationFrame(draw);
  }

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    Object.entries(saved).forEach(([k, v]) => {
      if (typeof v !== 'string') return;
      if (k === 'sheetTheme') {
        const option = [...form.querySelectorAll('input[name="sheetTheme"]')].find(el => el.value === v);
        if (option) option.checked = true;
      } else if (form.elements[k]) {
        form.elements[k].value = v;
      }
    });
  } catch (e) {}

  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(values()));
    } catch (e) {}
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 160);
  }
  window.addEventListener('pagehide', () => { if (saveTimer) save(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && saveTimer) save();
  });

  const noteInput = form.elements.notes;
  const notesCount = document.getElementById('notesCount');
  function updateNotesCount() {
    if (noteInput && notesCount) {
      notesCount.textContent = `${Array.from(noteInput.value).length} / 420文字`;
    }
  }

  function updatePreview() { updateNotesCount(); scheduleSave(); schedule(); }
  form.addEventListener('input', updatePreview);
  form.addEventListener('change', () => { updateNotesCount(); save(); schedule(); });

  function releasePortraitURL() {
    imageRequest++;
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null;
  }
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      feedback.textContent = '画像ファイルを選んでください。';
      return;
    }
    if (file.size > 18 * 1024 * 1024) {
      feedback.textContent = '画像が大きすぎます。18MB以下のファイルを選んでください。';
      return;
    }

    releasePortraitURL();
    const request = imageRequest;
    imageURL = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (request !== imageRequest) return;
      releasePortraitURL();
      portrait = img;
      schedule();
      feedback.textContent = '画像を読み込みました。';
    };
    img.onerror = () => {
      if (request !== imageRequest) return;
      releasePortraitURL();
      portrait = null;
      feedback.textContent = '画像を読み込めませんでした。';
      schedule();
    };
    img.src = imageURL;
  });

  document.getElementById('removePortrait').addEventListener('click', () => {
    portrait = null;
    input.value = '';
    releasePortraitURL();
    schedule();
    feedback.textContent = '画像を解除しました。';
  });

  document.getElementById('resetSheet').addEventListener('click', () => {
    if (!confirm('入力した内容をすべてリセットしますか？')) return;
    form.reset();
    portrait = null;
    input.value = '';
    releasePortraitURL();
    clearTimeout(saveTimer);
    saveTimer = 0;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    feedback.textContent = '入力をリセットしました。';
    if (sharePrompt) sharePrompt.hidden = true;
    updateNotesCount();
    schedule();
  });

  function isProhibitedSpecies(species) {
    const normalized = String(species || '').toLowerCase().replace(/\s+/g, '');
    return /^(?:全身機械|全身アンドロイド|完全自律型|アンドロイド|android|機械生命体|ロボット|robot)/.test(normalized);
  }

  document.getElementById('downloadSheet').addEventListener('click', () => {
    // メモ：保存時のフォーム読み取りはまとめて行う。
    const v = values();
    if (isProhibitedSpecies(v.species)) {
      feedback.textContent = '全身機械の自律型アンドロイドは制作できません。種族は人間または亜人にしてください。';
      form.elements.species?.focus();
      return;
    }

    draw();
    if (sharePrompt) sharePrompt.hidden = true;
    feedback.textContent = 'PNGを書き出しています…';
    const safe = (v.nameEn || v.nameJa || 'CHARACTER')
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 42);

    canvas.toBlob(blob => {
      if (!blob) {
        feedback.textContent = 'PNGの作成に失敗しました。';
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NYXQ_${safe}_CHARACTER_SHEET_WIDE.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      feedback.textContent = 'PNGのダウンロードを開始しました。ファイルをご確認ください。';
      if (sharePrompt) sharePrompt.hidden = false;
    }, 'image/png');
  });

  if (document.fonts?.ready) {
    document.fonts.ready.then(schedule).catch(() => {});
  }
  updateNotesCount();
  schedule();
})();
