/*!
 * share-card.js — 결과 요약 카드(1080×1350 PNG) 생성·저장
 * 카드에는 결과 요약만 담고, 이름·생년월일은 넣지 않는다. 그림은 브라우저 안에서만 그린다.
 */
(function (root) {
  'use strict';

  var W = 1080;
  var H = 1350;
  var SERIF = '"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo","AppleMyungjo","Batang",serif';
  var SANS = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrap(ctx, text, maxWidth) {
    var lines = [];
    var chars = String(text).split('');
    var line = '';
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = chars[i] === ' ' ? '' : chars[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function star(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#f2d79b';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw(data) {
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    // 배경
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1c0e35');
    g.addColorStop(.45, '#120a24');
    g.addColorStop(1, '#070410');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 촛불 빛
    var glow = ctx.createRadialGradient(W / 2, H * .82, 40, W / 2, H * .82, W * .72);
    glow.addColorStop(0, 'rgba(214,132,52,.30)');
    glow.addColorStop(.55, 'rgba(214,132,52,.08)');
    glow.addColorStop(1, 'rgba(214,132,52,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 별
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 90; i++) {
      star(ctx, rnd() * W, rnd() * H * .78, rnd() * 1.8 + .3, rnd() * .55 + .12);
    }

    // 테두리
    ctx.strokeStyle = 'rgba(217,184,119,.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, 44, 44, W - 88, H - 88, 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217,184,119,.18)';
    ctx.lineWidth = 1;
    roundRect(ctx, 60, 60, W - 120, H - 120, 20);
    ctx.stroke();

    ctx.textAlign = 'center';

    // 브랜드
    ctx.fillStyle = '#d9b877';
    ctx.font = '500 26px ' + SANS;
    ctx.fillText('별 빛 연 구 소', W / 2, 150);
    ctx.fillStyle = 'rgba(217,184,119,.55)';
    ctx.font = '400 19px ' + SANS;
    ctx.fillText('밤 의 점 사', W / 2, 188);

    // 문양
    ctx.strokeStyle = 'rgba(217,184,119,.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 130, 216); ctx.lineTo(W / 2 + 130, 216);
    ctx.stroke();
    ctx.fillStyle = '#f2d79b';
    ctx.font = '400 22px ' + SERIF;
    ctx.fillText('✦', W / 2, 224);

    // 제목
    ctx.fillStyle = '#f6ead0';
    ctx.font = '600 58px ' + SERIF;
    var titleLines = wrap(ctx, data.title || '오늘의 점사', 820);
    var y = 330;
    titleLines.slice(0, 3).forEach(function (line) {
      ctx.fillText(line, W / 2, y);
      y += 74;
    });

    // 부제
    ctx.fillStyle = 'rgba(242,215,155,.85)';
    ctx.font = '400 28px ' + SERIF;
    if (data.subtitle) {
      var subLines = wrap(ctx, data.subtitle, 800);
      subLines.slice(0, 2).forEach(function (line) {
        ctx.fillText(line, W / 2, y + 8);
        y += 40;
      });
    }

    // 본문
    y += 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(232,222,238,.94)';
    ctx.font = '400 32px ' + SANS;
    var lines = [];
    (data.lines || []).forEach(function (block) {
      wrap(ctx, block, 820).forEach(function (l) { lines.push(l); });
      lines.push('');
    });
    var maxY = 1075;
    var lineH = 50;
    for (var k = 0; k < lines.length; k++) {
      if (y > maxY) break;
      var line = lines[k];
      if (!line) { y += 20; continue; }
      ctx.fillStyle = line.indexOf('—') === 0 ? '#d9b877' : 'rgba(232,222,238,.94)';
      ctx.fillText(line, 130, y);
      y += lineH;
    }

    // 빈 자리를 채우는 큰 달 문양 (초승달, 아주 옅게)
    ctx.save();
    ctx.globalAlpha = .18;
    ctx.fillStyle = '#d9b877';
    ctx.beginPath();
    ctx.arc(W / 2, 960, 118, 0, Math.PI * 2);
    ctx.arc(W / 2 + 52, 934, 96, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.globalAlpha = .35;
    ctx.strokeStyle = '#d9b877';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W / 2, 960, 138, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 맺음말
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(242,215,155,.72)';
    ctx.font = '400 24px ' + SERIF;
    ctx.fillText('촛불 밑에서 듣고, 촛불 밑에서 잊는다', W / 2, 1100);

    // 푸터
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(217,184,119,.3)';
    ctx.beginPath();
    ctx.moveTo(130, 1160); ctx.lineTo(W - 130, 1160);
    ctx.stroke();

    ctx.fillStyle = '#d9b877';
    ctx.font = '500 26px ' + SANS;
    ctx.fillText('더 깊은 2027 월별 운세 · 14쪽 리포트', W / 2, 1214);
    ctx.fillStyle = '#f2d79b';
    ctx.font = '600 30px ' + SANS;
    ctx.fillText('litt.ly/6park9_', W / 2, 1258);
    ctx.fillStyle = 'rgba(185,174,203,.6)';
    ctx.font = '400 18px ' + SANS;
    ctx.fillText('오락 목적의 점사 · 별빛연구소', W / 2, 1300);

    return canvas;
  }

  function download(data) {
    var canvas = draw(data);
    return new Promise(function (resolve, reject) {
      try {
        canvas.toBlob(function (blob) {
          if (!blob) { reject(new Error('이미지를 만들지 못했습니다.')); return; }
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'byeolbit-' + (data.kind || 'reading') + '.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          resolve(true);
        }, 'image/png');
      } catch (e) {
        reject(e);
      }
    });
  }

  root.ShareCard = { draw: draw, download: download, W: W, H: H };
})(typeof globalThis !== 'undefined' ? globalThis : this);
