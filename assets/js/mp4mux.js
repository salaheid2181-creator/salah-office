// بيكتب ملف MP4 عادي (مش مقطّع) من قطع H.264 جاية من VideoEncoder.
// moov قبل mdat (بيفتح دغري)، مع جدول اللقطات الكاملة (stss) حتى التقديم والرجوع يشتغلوا.
(function (root) {
  "use strict";

  function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
  function u16(n) { return [(n >>> 8) & 255, n & 255]; }
  function str(s) { return Array.prototype.map.call(s, function (c) { return c.charCodeAt(0); }); }

  // صندوق: الحجم + النوع + المحتوى (array أو Uint8Array)
  function box(type, parts) {
    var len = 8, i;
    for (i = 0; i < parts.length; i++) len += parts[i].length;
    var out = new Uint8Array(len);
    out.set(u32(len), 0);
    out.set(str(type), 4);
    var off = 8;
    for (i = 0; i < parts.length; i++) { out.set(parts[i], off); off += parts[i].length; }
    return out;
  }
  function full(type, version, flags, parts) {
    return box(type, [[version].concat(u32(flags).slice(1))].concat(parts));
  }
  var MATRIX = [].concat(u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000));

  // جدول المدد (stts): مجموعات بنفس المدة
  function sttsOf(samples) {
    var runs = [], last = -1, run = 0;
    samples.forEach(function (s) {
      if (s.duration === last) run++;
      else { if (run) runs.push([run, last]); last = s.duration; run = 1; }
    });
    if (run) runs.push([run, last]);
    var body = [].concat(u32(runs.length));
    runs.forEach(function (e) { body = body.concat(u32(e[0]), u32(e[1])); });
    return full("stts", 0, 0, [body]);
  }
  function stszOf(samples) {
    var b = new Uint8Array(8 + samples.length * 4), v = new DataView(b.buffer);
    v.setUint32(0, 0); v.setUint32(4, samples.length);
    samples.forEach(function (s, k) { v.setUint32(8 + k * 4, s.data.length); });
    return full("stsz", 0, 0, [b]);
  }
  // وصف AAC (esds): الطولات كلها أصغر من 128 فبايت وحدة بتكفي
  function esds(asc) {
    var dsi = [0x05, asc.length].concat(Array.prototype.slice.call(asc));
    var dcd = [0x04, 13 + dsi.length, 0x40, 0x15, 0, 0, 0].concat(u32(128000), u32(128000), dsi);
    var es = [0x03, 3 + dcd.length + 3].concat(u16(2), [0], dcd, [0x06, 1, 0x02]);
    return full("esds", 0, 0, [es]);
  }
  // تراك الصوت (AAC). a: {sampleRate, channels, asc, samples:[{data, duration}]}
  function audioTrak(a, chunkOffset, movieTs) {
    var total = 0;
    a.samples.forEach(function (s) { total += s.duration; });
    var mp4a = box("mp4a", [
      [0, 0, 0, 0, 0, 0], u16(1), u32(0), u32(0),
      u16(a.channels), u16(16), u16(0), u16(0), u32(a.sampleRate << 16),
      esds(a.asc)
    ]);
    var stbl = box("stbl", [
      full("stsd", 0, 0, [u32(1), mp4a]),
      sttsOf(a.samples),
      full("stsc", 0, 0, [u32(1), u32(1), u32(a.samples.length), u32(1)]),
      stszOf(a.samples),
      full("stco", 0, 0, [u32(1), u32(chunkOffset)])
    ]);
    var minf = box("minf", [
      full("smhd", 0, 0, [u16(0), u16(0)]),
      box("dinf", [full("dref", 0, 0, [u32(1), full("url ", 0, 1, [])])]),
      stbl
    ]);
    var mdia = box("mdia", [
      full("mdhd", 0, 0, [u32(0), u32(0), u32(a.sampleRate), u32(total), u16(0x55c4), u16(0)]),
      full("hdlr", 0, 0, [u32(0), str("soun"), u32(0), u32(0), u32(0), str("SalahGroup"), [0]]),
      minf
    ]);
    var dur = Math.round(total / a.sampleRate * movieTs);
    var tkhd = full("tkhd", 0, 3, [u32(0), u32(0), u32(2), u32(0), u32(dur), u32(0), u32(0),
      u16(0), u16(1), u16(0x0100), u16(0), MATRIX, u32(0), u32(0)]);
    return { box: box("trak", [tkhd, mdia]), dur: dur };
  }

  // samples: [{data: Uint8Array, key: bool, duration: بوحدات timescale}]
  // opts.audio (اختياري): تراك صوت AAC من AudioEncoder
  function mux(opts) {
    var w = opts.width, h = opts.height, ts = opts.timescale, samples = opts.samples, audio = opts.audio;
    var total = 0, mdatLen = 0, audioLen = 0, i;
    for (i = 0; i < samples.length; i++) { total += samples[i].duration; mdatLen += samples[i].data.length; }
    if (audio) for (i = 0; i < audio.samples.length; i++) audioLen += audio.samples[i].data.length;
    var movieTs = 1000, movieDur = Math.round(total / ts * movieTs);

    var ftyp = box("ftyp", [str("isom"), u32(0x200), str("isomiso2avc1mp41")]);

    function build(chunkOffset) {
      // stts: مجموعات بنفس المدة
      var stts = [], last = -1, run = 0;
      samples.forEach(function (s) {
        if (s.duration === last) run++;
        else { if (run) stts.push([run, last]); last = s.duration; run = 1; }
      });
      if (run) stts.push([run, last]);
      var sttsBody = [].concat(u32(stts.length));
      stts.forEach(function (e) { sttsBody = sttsBody.concat(u32(e[0]), u32(e[1])); });

      var keys = [];
      samples.forEach(function (s, k) { if (s.key) keys.push(k + 1); });
      var stssBody = [].concat(u32(keys.length));
      keys.forEach(function (k) { stssBody = stssBody.concat(u32(k)); });

      var stszBody = new Uint8Array(8 + samples.length * 4);
      var sv = new DataView(stszBody.buffer);
      sv.setUint32(0, 0); sv.setUint32(4, samples.length);
      samples.forEach(function (s, k) { sv.setUint32(8 + k * 4, s.data.length); });

      var avc1 = box("avc1", [
        [0, 0, 0, 0, 0, 0], u16(1),          // reserved, data_reference_index
        new Array(16).fill(0),               // pre_defined/reserved
        u16(w), u16(h),
        u32(0x00480000), u32(0x00480000),    // 72 dpi
        u32(0), u16(1),                      // reserved, frame_count
        new Array(32).fill(0),               // compressorname
        u16(0x0018), u16(0xffff),            // depth, pre_defined
        box("avcC", [opts.avcC])
      ]);

      var stbl = box("stbl", [
        full("stsd", 0, 0, [u32(1), avc1]),
        full("stts", 0, 0, [sttsBody]),
        full("stss", 0, 0, [stssBody]),
        full("stsc", 0, 0, [u32(1), u32(1), u32(samples.length), u32(1)]),
        full("stsz", 0, 0, [stszBody]),
        full("stco", 0, 0, [u32(1), u32(chunkOffset)])
      ]);
      var minf = box("minf", [
        full("vmhd", 0, 1, [u16(0), u16(0), u16(0), u16(0)]),
        box("dinf", [full("dref", 0, 0, [u32(1), full("url ", 0, 1, [])])]),
        stbl
      ]);
      var mdia = box("mdia", [
        full("mdhd", 0, 0, [u32(0), u32(0), u32(ts), u32(total), u16(0x55c4), u16(0)]),
        full("hdlr", 0, 0, [u32(0), str("vide"), u32(0), u32(0), u32(0), str("SalahGroup"), [0]]),
        minf
      ]);
      var tkhd = full("tkhd", 0, 3, [u32(0), u32(0), u32(1), u32(0), u32(movieDur), u32(0), u32(0),
        u16(0), u16(0), u16(0), u16(0), MATRIX, u32(w << 16), u32(h << 16)]);
      var trak = box("trak", [tkhd, mdia]);
      var traks = [trak], dur = movieDur;
      if (audio) {
        // الصوت بعد الفيديو بنفس الـ mdat
        var at = audioTrak(audio, chunkOffset + mdatLen, movieTs);
        traks.push(at.box);
        dur = Math.max(dur, at.dur);
      }
      var mvhd = full("mvhd", 0, 0, [u32(0), u32(0), u32(movieTs), u32(dur), u32(0x00010000), u16(0x0100), u16(0),
        u32(0), u32(0), MATRIX, new Array(24).fill(0), u32(audio ? 3 : 2)]);
      return box("moov", [mvhd].concat(traks));
    }

    // الحجم ما بيتغيّر مع الـ offset، فمنبني مرتين
    var moovLen = build(0).length;
    var moov = build(ftyp.length + moovLen + 8);

    var parts = [ftyp, moov, new Uint8Array(u32(mdatLen + audioLen + 8)), new Uint8Array(str("mdat"))];
    samples.forEach(function (s) { parts.push(s.data); });
    if (audio) audio.samples.forEach(function (s) { parts.push(s.data); });
    return new Blob(parts, { type: "video/mp4" });
  }

  root.SGMp4Mux = { mux: mux };
})(typeof window !== "undefined" ? window : globalThis);
