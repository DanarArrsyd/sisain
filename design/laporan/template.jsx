// Acuan tampilan laporan PDF Sisain. Bukan kode produksi: angkanya data contoh.
// Di app, semua angka datang dari src/domain/, dan komponen ini hanya menampilkannya.
import React from 'react';
import { Document, Page, View, Text, Svg, Path, Circle, Font } from '@react-pdf/renderer';

const c = {
  primary: '#1e6fd9', move: '#185bb3', moveSoft: '#e8f0fc', lime: '#d6f25c', ink: '#1b2733', muted: '#5b6b79',
  line: '#d9e1e8', sunken: '#eef2f6', out: '#d11f1f', outSoft: '#fdebec', in: '#0f7a3a', inSoft: '#e3f6e8', white: '#ffffff',
};
const tone = { out: [c.out, c.outSoft], in: [c.in, c.inSoft], move: [c.move, c.moveSoft], ink: [c.ink, c.sunken] };

export const registerFonts = (src) => {
  Font.register({ family: 'PJS', fonts: [500, 600, 700, 800].map((w) => ({ src: src(w), fontWeight: w })) });
  Font.registerHyphenationCallback((word) => [word]);
};

const rp = (n) => 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const signed = (n, kind) => (kind === 'in' ? '+' : kind === 'out' ? '-' : '') + rp(n);
const T = ({ s = 10, w = 500, color = c.ink, style, children, ...p }) => (
  <Text style={{ fontFamily: 'PJS', fontSize: s, fontWeight: w, color, lineHeight: 1.4, ...style }} {...p}>{children}</Text>
);
const H = ({ children }) => <T s={13} w={800} style={{ letterSpacing: -0.2, marginBottom: 6 }} minPresenceAhead={60}>{children}</T>;

// Si Sisa mengintip dari balik saku. Hanya di halaman pertama.
const SiSisa = () => (
  <Svg width={96} height={62} viewBox="-5 -5 242 156" style={{ position: 'absolute', right: 44, top: 74 }}>
    <Circle cx={116} cy={116} r={116} fill={c.lime} />
    <Circle cx={78} cy={78} r={25} fill={c.white} /><Circle cx={154} cy={78} r={25} fill={c.white} />
    <Circle cx={71} cy={82} r={13} fill="#0f1e2e" /><Circle cx={147} cy={82} r={13} fill="#0f1e2e" />
  </Svg>
);

const Shell = ({ title, range, meta, note, sample, children }) => (
  <Page size="A4" style={{ paddingTop: 44, paddingBottom: 62, backgroundColor: c.white }}>
    <View style={{ marginTop: -44, height: 148, backgroundColor: c.primary, paddingHorizontal: 40, paddingTop: 26 }}>
      <T s={17} w={800} color={c.white} style={{ letterSpacing: -0.9 }}>sisain</T>
      <T s={23} w={800} color={c.white} style={{ letterSpacing: -0.7, marginTop: 5, lineHeight: 1.25 }}>{title}</T>
      <T s={11} w={600} color={c.white} style={{ marginTop: 2 }}>{range}</T>
      <SiSisa />
    </View>
    <View style={{ marginTop: -18, height: 34, backgroundColor: c.white, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 40, paddingTop: 11 }}>
      <Svg width={515} height={5} viewBox="0 0 515 5"><Path d="M2.5 2.5H512.5" stroke={c.primary} strokeWidth={4} strokeLinecap="round" strokeDasharray="17 16.2" /></Svg>
    </View>
    <View style={{ paddingHorizontal: 40 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
        <T s={9.5} w={600} color={c.muted}>{meta}</T>
        {sample ? <T s={9.5} w={700} color={c.move}>Contoh data</T> : null}
      </View>
      {children}
    </View>
    <View fixed style={{ position: 'absolute', left: 40, right: 40, top: 792, height: 26, paddingTop: 8, borderTopWidth: 1, borderTopColor: c.line, flexDirection: 'row', justifyContent: 'space-between' }}>
      <T s={8.5} color={c.muted}>{note}</T>
      <Text style={{ fontFamily: 'PJS', fontSize: 8.5, fontWeight: 600, color: c.muted, width: 120, textAlign: 'right' }} render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`} />
    </View>
  </Page>
);

const Box = ({ label, value, kind, flex = 1 }) => {
  const [fg, bg] = kind === 'left' ? [c.lime, c.primary] : tone[kind];
  return (
    <View style={{ flex, backgroundColor: bg, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 12 }}>
      <T s={9.5} w={700} color={kind === 'left' ? c.white : fg}>{label}</T>
      <T s={15} w={800} color={fg} style={{ letterSpacing: -0.4 }}>{value}</T>
    </View>
  );
};
const NOTE = 'Catatan pribadi, bukan dokumen resmi bank.';

export const Ringkasan = ({ d }) => {
  const left = d.masuk - d.keluar;
  const diff = d.lalu == null ? null : d.keluar - d.lalu;
  return (
    <Document title={`Ringkasan keuangan ${d.range}`} author="Sisain" language="id">
      <Shell title="Ringkasan keuangan" range={d.range} meta={d.meta} note={NOTE} sample={d.sample}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Box label="Masuk" value={rp(d.masuk)} kind="in" />
          <Box label="Keluar" value={rp(d.keluar)} kind="out" />
          {left >= 0 ? <Box label="Tersisa dari yang masuk" value={rp(left)} kind="left" /> : <Box label="Keluar lebih besar" value={rp(left)} kind="out" />}
        </View>
        {diff == null ? null : (
          <T s={10.5} w={600} style={{ marginTop: 10 }}>
            {diff === 0 ? 'Pengeluaran sama dengan periode lalu.' : `Pengeluaran ${rp(diff)} ${diff < 0 ? 'lebih kecil' : 'lebih besar'} dari periode lalu (${rp(d.lalu)}).`}
          </T>
        )}
        <View style={{ marginTop: 20 }}>
          <H>Pengeluaran per kategori</H>
          {d.kategori.map((k) => {
            const sisa = k.budget == null ? null : k.budget - k.keluar;
            const pct = k.budget ? Math.min(1, k.keluar / k.budget) : 0;
            return (
              <View key={k.nama} wrap={false} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: c.line }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <T s={10.5} w={700} style={{ flex: 1 }}>{k.nama}</T>
                  <T s={10.5} w={700} color={c.out} style={{ width: 96, textAlign: 'right' }}>{signed(k.keluar, 'out')}</T>
                  <T s={9.5} color={c.muted} style={{ width: 110, textAlign: 'right' }}>{k.budget == null ? 'Tanpa budget' : `dari ${rp(k.budget)}`}</T>
                  <T s={9.5} w={700} color={sisa != null && sisa < 0 ? c.out : c.ink} style={{ width: 112, textAlign: 'right' }}>
                    {sisa == null ? '' : sisa < 0 ? `Lewat ${rp(sisa)}` : sisa === 0 ? 'Pas' : `Sisa ${rp(sisa)}`}
                  </T>
                </View>
                {k.budget ? (
                  <View style={{ marginTop: 5, height: 6, borderRadius: 3, backgroundColor: c.sunken }}>
                    <View style={{ height: 6, borderRadius: 3, width: `${Math.max(1.5, pct * 100)}%`, backgroundColor: sisa < 0 ? c.out : c.primary }} />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 28, marginTop: 18 }} wrap={false}>
          <View style={{ flex: 1 }}>
            <H>Pengeluaran terbesar</H>
            {d.terbesar.map((x) => (
              <View key={x.nama + x.tgl} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderTopWidth: 1, borderTopColor: c.line }}>
                <T s={10} w={600}>{x.nama}  <T s={9} color={c.muted}>{x.tgl}</T></T>
                <T s={10} w={700} color={c.out}>{signed(x.nominal, 'out')}</T>
              </View>
            ))}
          </View>
          <View style={{ flex: 1 }}>
            <H>{`Saldo per ${d.per}`}</H>
            {d.saldo.map((x) => (
              <View key={x.akun} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderTopWidth: 1, borderTopColor: c.line }}>
                <T s={10} w={600}>{x.akun}</T>
                <T s={10} w={700}>{(x.nominal < 0 ? '-' : '') + rp(x.nominal)}</T>
              </View>
            ))}
          </View>
        </View>
      </Shell>
    </Document>
  );
};

const col = { tgl: { width: 62 }, ket: { flex: 1, paddingRight: 8 }, nom: { width: 104, textAlign: 'right' }, sal: { width: 104, textAlign: 'right' } };
export const Mutasi = ({ d }) => {
  const withSaldo = d.saldoAwal != null;
  return (
    <Document title={`Mutasi ${d.akun} ${d.range}`} author="Sisain" language="id">
      <Shell title={`Mutasi ${d.akun}`} range={d.range} meta={d.meta} note={NOTE} sample={d.sample}>
        {withSaldo ? (
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <Box label="Saldo awal" value={rp(d.saldoAwal)} kind="ink" />
            <Box label="Saldo akhir" value={rp(d.saldoAkhir)} kind="left" />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Box label="Masuk" value={rp(d.masuk)} kind="in" />
          <Box label="Keluar" value={rp(d.keluar)} kind="out" />
          <Box label={withSaldo ? 'Pindah keluar' : 'Pindah'} value={rp(d.pindah)} kind="move" />
        </View>
        <View style={{ marginTop: 20 }}>
          <View fixed style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1.5, borderBottomColor: c.ink }}>
            <T s={9.5} w={700} style={col.tgl}>Tanggal</T><T s={9.5} w={700} style={col.ket}>Keterangan</T>
            <T s={9.5} w={700} style={col.nom}>Nominal</T>{withSaldo ? <T s={9.5} w={700} style={col.sal}>Saldo</T> : null}
          </View>
          {d.baris.map((x, i) => (
            <View key={i} wrap={false} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <T s={9.5} color={c.muted} style={col.tgl}>{x.tgl}</T>
              <View style={col.ket}><T s={10.5} w={600}>{x.nama}</T><T s={8.5} color={c.muted}>{x.sub}</T></View>
              <T s={10.5} w={700} color={tone[x.kind][0]} style={col.nom}>{x.kind === 'move' && x.arah ? x.arah + rp(x.nominal) : signed(x.nominal, x.kind)}</T>
              {withSaldo ? <T s={10} w={600} style={col.sal}>{rp(x.saldo)}</T> : null}
            </View>
          ))}
        </View>
      </Shell>
    </Document>
  );
};
