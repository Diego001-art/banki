import type { ReactNode } from "react";

/* Бланки договора: декоративная иллюстрация без читаемого текста. Те же .stage / .bcard и тот же JS, что у карусели карт. */
const L = (w: number, k?: string | number) => <i key={k} className="dl" style={{ width: w + "%" }} />;
const lines = (ws: number[]) => ws.map((w, i) => L(w, i));

// фиксированный узор 7x7, ничего не кодирует
const QR = ["1110101", "1010111", "1110010", "0110101", "1110110", "1010011", "1110101"];

function Qr() {
  return (
    <div className="ds4-qr">
      {QR.flatMap((row, r) => [...row].map((v, c) => <b key={r * 7 + c} className={v === "1" ? "on" : ""} />))}
    </div>
  );
}

const BARCODE = [2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2];

function Car() {
  return (
    <svg viewBox="0 0 64 32" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 22v-5c0-2 1-3 3-3.5l8-1.5 7-7c1-1 2-1.5 3.5-1.5H40c1.5 0 2.5.5 3.5 1.5l6 6.5 6.5 1.5c2 .5 3 1.5 3 3.5V22c0 1-.5 1.5-1.5 1.5H55" />
      <path d="M13 23.5H8c-1 0-2-.5-2-1.5" />
      <path d="M22 23.5h24" />
      <path d="M21 13.5h25" />
      <circle cx="17.5" cy="23.5" r="4.5" />
      <circle cx="50.5" cy="23.5" r="4.5" />
    </svg>
  );
}

export function DocDeck() {
  return (
    <div className="deck deck-docs" aria-roledescription="карусель" aria-label="Иллюстрация: бланки договора" data-hero>
      <div className="stage" id="stage">
        {/* 1. Классический */}
        <div className="bcard doc-sheet ds1" aria-hidden="true"><div className="ds">
          <span className="ds1-band" />
          <div className="ds-pad">
            <i className="dh ds1-title" />
            <div className="ds-gap" />
            {lines([100, 94, 98, 62])}
            <div className="ds-gap" />
            {lines([96, 100, 88, 54])}
            <div className="ds-gap" />
            {lines([100, 90, 70])}
            <div className="ds1-tbl">
              {[0, 1, 2].map((r) => [<span key={"a" + r}><i className="dl" style={{ width: 70 - r * 8 + "%" }} /></span>, <span key={"b" + r}><i className="dl dl-d" style={{ width: 50 + r * 10 + "%" }} /></span>])}
            </div>
            <div className="ds1-sign">
              <div><svg viewBox="0 0 60 24" className="ds1-ink" fill="none" stroke="#1E3A8A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17c5-10 8-13 10-10s-4 13 1 12 6-12 10-9-2 9 2 8 6-6 9-5 3 4 7 2 6-6 8-4" /></svg><u /></div>
              <div><u /></div>
            </div>
          </div>
        </div></div>

        {/* 2. Бумага с печатью */}
        <div className="bcard doc-sheet ds2" aria-hidden="true"><div className="ds">
          <span className="ds2-frame" />
          <div className="ds-pad">
            <i className="dh" style={{ width: "46%" }} />
            <div className="ds-gap" />
            {[[100, 82], [96, 100, 60], [100, 88], [92, 100, 70], [98, 58], [100, 94, 66]].map((ws, i) => (
              <div className="ds2-cl" key={i}><b />{<div>{lines(ws)}</div>}</div>
            ))}
          </div>
          <svg className="ds2-stamp" viewBox="0 0 100 100" fill="none" stroke="#FF8A65" aria-hidden="true">
            <circle cx="50" cy="50" r="46" strokeWidth="3" />
            <circle cx="50" cy="50" r="36" strokeWidth="1.6" />
            <path d="M50 30l5.3 10.8 11.9 1.7-8.6 8.4 2 11.9L50 57.2l-10.6 5.6 2-11.9-8.6-8.4 11.9-1.7z" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </div></div>

        {/* 3. Холодный тон */}
        <div className="bcard doc-sheet ds3" aria-hidden="true"><div className="ds">
          <span className="ds3-stripe" />
          <div className="ds-pad">
            <div className="ds3-head"><span className="ds3-sq" /><div>{lines([86, 56])}</div></div>
            <div className="ds-gap" />
            <div className="ds3-amount"><i className="dl" style={{ width: "34%" }} /><i className="ds3-big" /></div>
            <div className="ds-gap" />
            {lines([100, 92, 98, 70, 96, 100, 48])}
            <div className="ds3-code">{BARCODE.map((w, i) => <b key={i} style={{ flexGrow: w }} />)}</div>
          </div>
        </div></div>

        {/* 4. Современный */}
        <div className="bcard doc-sheet ds4" aria-hidden="true"><div className="ds">
          <div className="ds-pad">
            <i className="dh ds4-title" />
            <span className="ds4-line" />
            <div className="ds4-car"><span><Car /></span><div>{lines([90, 64])}</div></div>
            {[78, 92, 66, 84, 72, 88].map((w, i) => (
              <div className="ds4-ck" key={i}>
                <svg viewBox="0 0 12 12" fill="none" stroke="#3B5BD9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="5.2" strokeWidth="1" /><path d="M3.6 6.2l1.7 1.7 3.2-3.5" /></svg>
                {L(w)}
              </div>
            ))}
            <Qr />
          </div>
        </div></div>
      </div>
    </div>
  );
}
