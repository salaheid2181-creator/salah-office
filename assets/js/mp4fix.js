// بيصلّح مدة فيديو MP4 يلي بيطلع من MediaRecorder (fragmented MP4 بلا مدة):
// بيحسب المدة الحقيقية من القطع (moof)، وبيكتبها بالـ mvhd و tkhd و mdhd، وبيزيد mehd جوّا mvex.
// هيك تلفونات وواتساب وتيكتوك بيعرفوا طول الفيديو من الأول.
(function (root) {
  "use strict";

  function type(dv, off) {
    return String.fromCharCode(dv.getUint8(off + 4), dv.getUint8(off + 5), dv.getUint8(off + 6), dv.getUint8(off + 7));
  }
  function boxes(dv, start, end) {
    var out = [], off = start;
    while (off + 8 <= end) {
      var size = dv.getUint32(off);
      var hdr = 8;
      if (size === 1) { size = Number(dv.getBigUint64(off + 8)); hdr = 16; }
      else if (size === 0) size = end - off;
      if (size < 8 || off + size > end) break;
      out.push({ type: type(dv, off), off: off, size: size, body: off + hdr });
      off += size;
    }
    return out;
  }
  function child(dv, box, t) {
    var list = boxes(dv, box.body, box.off + box.size);
    for (var i = 0; i < list.length; i++) if (list[i].type === t) return list[i];
    return null;
  }

  // بيرجّع Uint8Array مصلّح، أو null إذا الملف مش بالشكل المتوقّع
  function fix(buffer) {
    var dv = new DataView(buffer);
    var top = boxes(dv, 0, buffer.byteLength);
    var moov = top.filter(function (b) { return b.type === "moov"; })[0];
    if (!moov) return null;
    var mvhd = child(dv, moov, "mvhd"), trak = child(dv, moov, "trak"), mvex = child(dv, moov, "mvex");
    if (!mvhd || !trak || !mvex) return null;
    if (child(dv, mvex, "mehd")) return null; // فيه مدة أصلاً
    var tkhd = child(dv, trak, "tkhd"), mdia = child(dv, trak, "mdia");
    var mdhd = mdia && child(dv, mdia, "mdhd");
    var trex = child(dv, mvex, "trex");
    if (!tkhd || !mdhd || !trex) return null;

    var mvV = dv.getUint8(mvhd.body), mdV = dv.getUint8(mdhd.body), tkV = dv.getUint8(tkhd.body);
    var movieScale = dv.getUint32(mvhd.body + (mvV ? 20 : 12));
    var mediaScale = dv.getUint32(mdhd.body + (mdV ? 20 : 12));
    var defaultDur = dv.getUint32(trex.body + 12);

    // المدة: آخر وقت (tfdt) + مدة آخر قطعة
    var end = 0, absoluteOffsets = false;
    top.forEach(function (b) {
      if (b.type !== "moof") return;
      var traf = child(dv, b, "traf");
      if (!traf) return;
      var tfhd = child(dv, traf, "tfhd"), tfdt = child(dv, traf, "tfdt"), trun = child(dv, traf, "trun");
      if (!tfhd || !trun) return;
      var flags = dv.getUint32(tfhd.body) & 0xffffff;
      if (flags & 0x1) absoluteOffsets = true; // base-data-offset: ما منقدر نزيد بايتات
      var p = tfhd.body + 8, dflt = defaultDur;
      if (flags & 0x1) p += 8;
      if (flags & 0x2) p += 4;
      if (flags & 0x8) dflt = dv.getUint32(p);
      var base = 0;
      if (tfdt) base = dv.getUint8(tfdt.body) ? Number(dv.getBigUint64(tfdt.body + 4)) : dv.getUint32(tfdt.body + 4);
      var tf = dv.getUint32(trun.body) & 0xffffff;
      var count = dv.getUint32(trun.body + 4);
      var q = trun.body + 8;
      if (tf & 0x1) q += 4;
      if (tf & 0x4) q += 4;
      var per = (tf & 0x100 ? 4 : 0) + (tf & 0x200 ? 4 : 0) + (tf & 0x400 ? 4 : 0) + (tf & 0x800 ? 4 : 0);
      var sum = 0;
      for (var i = 0; i < count; i++) {
        sum += (tf & 0x100) ? dv.getUint32(q + i * per) : dflt;
      }
      end = Math.max(end, base + sum);
    });
    if (!end || absoluteOffsets) return null;

    var movieDur = Math.round(end / mediaScale * movieScale);

    var src = new Uint8Array(buffer);
    var mehd = new Uint8Array(20);
    var mv = new DataView(mehd.buffer);
    mv.setUint32(0, 20); mehd.set([109, 101, 104, 100], 4); // "mehd"
    mv.setUint32(8, 0x01000000);                            // version 1
    mv.setBigUint64(12, BigInt(movieDur));

    // منحط mehd بأول mvex
    var at = mvex.body;
    var out = new Uint8Array(src.length + 20);
    out.set(src.subarray(0, at), 0);
    out.set(mehd, at);
    out.set(src.subarray(at), at + 20);
    var o = new DataView(out.buffer);
    o.setUint32(moov.off, moov.size + 20);
    o.setUint32(mvex.off, mvex.size + 20);
    // المدد (الصناديق قبل mvex ما تحرّكت)
    if (mvV) o.setBigUint64(mvhd.body + 24, BigInt(movieDur)); else o.setUint32(mvhd.body + 16, movieDur);
    if (tkV) o.setBigUint64(tkhd.body + 28, BigInt(movieDur)); else o.setUint32(tkhd.body + 20, movieDur);
    if (mdV) o.setBigUint64(mdhd.body + 24, BigInt(end)); else o.setUint32(mdhd.body + 16, end);
    return out;
  }

  root.SGMp4Fix = { fix: fix };
})(typeof window !== "undefined" ? window : globalThis);
