/* ============================= PDF EXPORT =============================
   Builds a native PDF with jsPDF and AutoTable.
   Theme: Invoice-style — deep plum header panel, gold accents, white body,
   dark purple table headers. Portrait A4. Logo rendered in header. */

const PDF_COLORS = {
  plum:       [74,  30,  68],   // deep plum — sidebar & table headers
  plumDark:   [52,  18,  48],   // darker plum for accents
  plumLight:  [110, 60, 100],   // lighter plum for secondary elements
  gold:       [193, 156, 72],   // warm gold
  goldDeep:   [161, 120, 44],   // deep gold for text
  goldLight:  [220, 185, 110],  // light gold for hairlines
  ink:        [30,  25,  35],   // near-black body text
  muted:      [100, 90, 110],   // muted purple-grey
  faint:      [160, 150, 165],  // very faint for footers
  white:      [255, 255, 255],
  offWhite:   [250, 248, 252],  // page background tint
  rowAlt:     [247, 244, 250],  // alternating row
  line:       [210, 200, 220],  // table grid lines
  green:      [45,  120,  80],
  red:        [170,  55,  55],
  summaryBg:  [240, 234, 248],  // summary card background
};

function pdfText(v){ return v == null || v === '' ? '\u2014' : String(v); }
function fmtPdfINR(v){ return fmtINR(v).replace('\u20B9', 'INR '); }

function pdfRows(entries, map){
  return [...entries]
    .sort((a,b)=>(b.date||'').localeCompare(a.date||''))
    .map(map);
}

function loadPdfLogo(src){
  return new Promise((resolve, reject)=>{
    try{
      const img = new Image();
      img.decoding = 'async';
      img.onload = ()=>{
        try{
          const sz = Math.min(img.naturalWidth||img.width, img.naturalHeight||img.height);
          const canvas = document.createElement('canvas');
          canvas.width = sz; canvas.height = sz;
          const ctx = canvas.getContext('2d');
          if(!ctx){ reject(new Error('No canvas context')); return; }
          ctx.clearRect(0,0,sz,sz);
          ctx.save();
          ctx.beginPath();
          ctx.arc(sz/2, sz/2, sz/2, 0, Math.PI*2);
          ctx.closePath();
          ctx.clip();
          const sx=(img.naturalWidth-sz)/2, sy=(img.naturalHeight-sz)/2;
          ctx.drawImage(img, sx, sy, sz, sz, 0, 0, sz, sz);
          ctx.restore();
          resolve(canvas.toDataURL('image/png'));
        }catch(err){ reject(err); }
      };
      img.onerror = ()=>reject(new Error('Logo load failed'));
      img.src = new URL(src, window.location.href).href;
    }catch(err){ reject(err); }
  });
}

function cleanPdfFilename(v){
  return String(v||'client-report').replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,'-').toLowerCase();
}

const PDF_REPORTS = {
  all:            'Complete Client Statement',
  silverSent:     'Silver Sent',
  silverReceived: 'Silver Received',
  moneyReceive:   'Money Received',
  expenses:       'Expenses'
};

function entriesWithinRange(entries, from, to){
  return (entries||[]).filter(e=>{
    const d=e.date||'';
    return (!from||d>=from)&&(!to||d<=to);
  });
}

function dateRangeLabel(from, to){
  if(from&&to)  return `${fmtDate(from)} to ${fmtDate(to)}`;
  if(from)      return `From ${fmtDate(from)}`;
  if(to)        return `Up to ${fmtDate(to)}`;
  return 'All transaction dates';
}

function pdfSummary(report, ledger){
  if(report==='silverSent') return [
    ['Total Weight Sent',  fmtG(calcSilverSent(ledger))],
    ['Purified Weight',    fmtG(calcSilverSentFinal(ledger))],
    ['Total Amount',       fmtPdfINR(calcAmountFromSent(ledger))],
  ];
  if(report==='silverReceived') return [
    ['Total Weight Received', fmtG(calcSilverReceived(ledger))],
    ['Purified Weight',       fmtG(calcSilverReceivedFinal(ledger))],
  ];
  if(report==='moneyReceive') return [
    ['Total Money Received', fmtPdfINR(calcMoneyReceived(ledger))],
  ];
  if(report==='expenses') return [
    ['Total Expenses', fmtPdfINR(calcExpenses(ledger))],
  ];
  // 'all'
  return [
    ['Silver Sent',       fmtG(calcSilverSentFinal(ledger))],
    ['Silver Received',   fmtG(calcSilverReceivedFinal(ledger))],
    ['Net Silver Balance',`${netSilverBalance(ledger)>=0?'+':''}${fmtG(netSilverBalance(ledger))}`],
    ['Money Received',    fmtPdfINR(calcMoneyReceived(ledger))],
    ['Expenses',          fmtPdfINR(calcExpenses(ledger))],
    ['Net Cash Balance',  fmtPdfINR(netCashBalance(ledger))],
  ];
}

/* ── small drawing helpers ───────────────────────────────────────────── */
function drawRoundedRect(doc, x, y, w, h, r, style){
  doc.roundedRect(x, y, w, h, r, r, style);
}

/* thin gold horizontal rule */
function goldRule(doc, x, y, w, lw=0.4){
  doc.setDrawColor(...PDF_COLORS.gold);
  doc.setLineWidth(lw);
  doc.line(x, y, x+w, y);
}

/* ── main generator ──────────────────────────────────────────────────── */
async function generateClientPdf(options={}){
  if(!window.jspdf||!window.jspdf.jsPDF) throw new Error('PDF library not loaded');
  const client = currentClient();
  const year   = currentYear();
  if(!client) throw new Error('No client selected');

  const report   = PDF_REPORTS[options.report] ? options.report : 'all';
  const fromDate = options.fromDate||'';
  const toDate   = options.toDate||'';
  const src = currentLedger();
  const ledger = {
    ...src,
    silverSent:     entriesWithinRange(src.silverSent,     fromDate, toDate),
    silverReceived: entriesWithinRange(src.silverReceived, fromDate, toDate),
    moneyReceive:   entriesWithinRange(src.moneyReceive,   fromDate, toDate),
    expenses:       entriesWithinRange(src.expenses,       fromDate, toDate),
    openingSilver: report==='all'&&!fromDate&&!toDate ? src.openingSilver : 0,
    openingCash:   report==='all'&&!fromDate&&!toDate ? src.openingCash   : 0,
  };

  const { jsPDF } = window.jspdf;
  /* Portrait A4 */
  const doc = new jsPDF({orientation:'portrait', unit:'mm', format:'a4', putOnlyUsedFonts:true});
  const PW = doc.internal.pageSize.getWidth();   // 210
  const PH = doc.internal.pageSize.getHeight();  // 297
  const M  = 14; // side margin for body
  const BODY_X = M;
  const BODY_W = PW - M*2;

  let logo = null;
  try{ logo = await loadPdfLogo(LOGO_DATA_URI); }
  catch(e){ console.warn('Logo not added:', e); }

  /* ── HEADER ─────────────────────────────────────────────────────────
     Full-width plum band on top (60 mm) with logo centred + brand name.
     Right side shows report type and year. */
  const HEADER_H = 58;

  function drawHeader(){
    /* Plum background */
    doc.setFillColor(...PDF_COLORS.plum);
    doc.rect(0, 0, PW, HEADER_H, 'F');

    /* Gold bottom border of header */
    doc.setDrawColor(...PDF_COLORS.gold);
    doc.setLineWidth(1.2);
    doc.line(0, HEADER_H, PW, HEADER_H);

    /* Thin decorative gold line 3 mm above main border */
    doc.setLineWidth(0.3);
    doc.line(0, HEADER_H-3, PW, HEADER_H-3);

    const cx = PW/2;
    const logoSz = 22;
    const logoY  = 7;

    /* Logo circle backing */
    if(logo){
      try{
        doc.setFillColor(...PDF_COLORS.white);
        doc.circle(cx, logoY+logoSz/2, logoSz/2+2.5, 'F');
        doc.setDrawColor(...PDF_COLORS.gold);
        doc.setLineWidth(1);
        doc.circle(cx, logoY+logoSz/2, logoSz/2+2.5, 'S');
        doc.addImage(logo,'PNG', cx-logoSz/2, logoY, logoSz, logoSz);
      }catch(e){/* skip */}
    }

    /* Brand name */
    doc.setFont('times','bold');
    doc.setFontSize(17);
    doc.setTextColor(...PDF_COLORS.gold);
    doc.text(BRAND_NAME, cx, logoY+logoSz+8, {align:'center'});

    /* Sub-label */
    doc.setFont('helvetica','normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.goldLight);
    doc.text('CONFIDENTIAL CLIENT STATEMENT', cx, logoY+logoSz+14, {align:'center'});

    /* Gold ornament rule under sub-label */
    const ruleHalf = 28;
    doc.setDrawColor(...PDF_COLORS.gold);
    doc.setLineWidth(0.5);
    doc.line(cx-ruleHalf, logoY+logoSz+17, cx+ruleHalf, logoY+logoSz+17);

    /* Right side — year & report badge */
    doc.setFillColor(...PDF_COLORS.plumDark);
    const badgeW=50, badgeH=10, badgeX=PW-M-badgeW, badgeY=6;
    drawRoundedRect(doc, badgeX, badgeY, badgeW, badgeH, 2, 'F');
    doc.setDrawColor(...PDF_COLORS.goldLight);
    doc.setLineWidth(0.3);
    drawRoundedRect(doc, badgeX, badgeY, badgeW, badgeH, 2, 'S');
    doc.setFont('helvetica','bold');
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.gold);
    doc.text(`FINANCIAL YEAR ${year?year.year:'—'}`, badgeX+badgeW/2, badgeY+6.5, {align:'center'});

    /* Report type under badge */
    doc.setFont('helvetica','normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.goldLight);
    doc.text(PDF_REPORTS[report].toUpperCase(), PW-M, badgeY+badgeH+5, {align:'right'});
  }

  /* ── FOOTER ────────────────────────────────────────────────────────── */
  function drawFooter(page, total){
    /* Plum strip */
    doc.setFillColor(...PDF_COLORS.plum);
    doc.rect(0, PH-14, PW, 14, 'F');
    doc.setDrawColor(...PDF_COLORS.gold);
    doc.setLineWidth(0.5);
    doc.line(0, PH-14, PW, PH-14);

    doc.setFont('helvetica','normal');
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.goldLight);
    doc.text(`${BRAND_NAME}  \u2022  Confidential`, M, PH-6);
    doc.text(`Page ${page} of ${total}`, PW-M, PH-6, {align:'right'});
  }

  /* ── CLIENT INFO BAND ───────────────────────────────────────────────
     White band below header with client name (left) and meta (right). */
  const INFO_Y = HEADER_H+2;
  const INFO_H = 26;

  function drawClientBand(){
    /* Subtle off-white background */
    doc.setFillColor(...PDF_COLORS.offWhite);
    doc.rect(0, INFO_Y, PW, INFO_H, 'F');

    /* Left: BILL TO label + client name */
    doc.setFillColor(...PDF_COLORS.plum);
    const tagW=22, tagH=6;
    drawRoundedRect(doc, M, INFO_Y+4, tagW, tagH, 1.5, 'F');
    doc.setFont('helvetica','bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.white);
    doc.text('CLIENT', M+tagW/2, INFO_Y+4+4.2, {align:'center'});

    doc.setFont('times','bold');
    doc.setFontSize(15);
    doc.setTextColor(...PDF_COLORS.plum);
    doc.text(pdfText(client.name).toUpperCase(), M, INFO_Y+18);

    /* Right: date range + status */
    const rx = PW-M;
    doc.setFont('helvetica','normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.muted);
    doc.text(`Date range: ${dateRangeLabel(fromDate, toDate)}`, rx, INFO_Y+10, {align:'right'});
    doc.text(`Year status: ${year?year.status:'\u2014'}`, rx, INFO_Y+17, {align:'right'});

    /* Bottom rule */
    goldRule(doc, 0, INFO_Y+INFO_H, PW, 0.4);
  }

  /* ── SUMMARY CARDS ──────────────────────────────────────────────────
     Renders summary metrics as bordered cards in a row grid.
     Returns the Y coordinate after the cards. */
  function drawSummaryCards(startY, summary){
    const cols     = Math.min(3, summary.length);
    const gap      = 4;
    const cardW    = (BODY_W - gap*(cols-1)) / cols;
    const cardH    = 22;
    const rows     = Math.ceil(summary.length/cols);

    summary.forEach(([label, value], i)=>{
      const col = i%cols, row = Math.floor(i/cols);
      const cx  = BODY_X + col*(cardW+gap);
      const cy  = startY + row*(cardH+gap);

      /* Card background */
      doc.setFillColor(...PDF_COLORS.summaryBg);
      drawRoundedRect(doc, cx, cy, cardW, cardH, 3, 'F');

      /* Left accent bar in plum */
      doc.setFillColor(...PDF_COLORS.plum);
      drawRoundedRect(doc, cx, cy, 3.5, cardH, 1.5, 'F');

      /* Gold border */
      doc.setDrawColor(...PDF_COLORS.gold);
      doc.setLineWidth(0.3);
      drawRoundedRect(doc, cx, cy, cardW, cardH, 3, 'S');

      /* Label */
      doc.setFont('helvetica','bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...PDF_COLORS.plumLight);
      doc.text(label.toUpperCase(), cx+7, cy+8);

      /* Value */
      doc.setFont('helvetica','bold');
      doc.setFontSize(11);
      doc.setTextColor(...PDF_COLORS.plum);
      doc.text(value, cx+cardW-5, cy+17, {align:'right'});
    });

    return startY + rows*(cardH+gap) + 4;
  }

  /* ── SECTION TABLE ─────────────────────────────────────────────────── */
  function section(title, columns, rows, totalLine, columnStyles, currentY){
    if(currentY > PH-50){ doc.addPage(); drawHeader(); currentY = HEADER_H+4; }

    /* Section heading bar */
    doc.setFillColor(...PDF_COLORS.plum);
    doc.rect(BODY_X, currentY, BODY_W, 8, 'F');
    doc.setFont('helvetica','bold');
    doc.setFontSize(8);
    doc.setTextColor(...PDF_COLORS.gold);
    doc.text(title.toUpperCase(), BODY_X+4, currentY+5.5);

    /* Total line on right of heading */
    doc.setFont('helvetica','normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_COLORS.goldLight);
    doc.text(totalLine, BODY_X+BODY_W-3, currentY+5.5, {align:'right'});

    doc.autoTable({
      startY: currentY+8,
      head: [columns],
      body: rows.length ? rows : [columns.map((_,i)=>i===0?'No entries recorded':'')],
      margin: {left:BODY_X, right:M, top:HEADER_H+4, bottom:18},
      theme: 'grid',
      styles:{
        font:'helvetica', fontSize:7.2,
        cellPadding:2.4,
        textColor: PDF_COLORS.ink,
        lineColor: PDF_COLORS.line,
        lineWidth: 0.15,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles:{
        fillColor: PDF_COLORS.plumDark,
        textColor: PDF_COLORS.goldLight,
        fontStyle: 'bold',
        fontSize:  6.8,
        halign:    'left',
      },
      alternateRowStyles:{ fillColor: PDF_COLORS.rowAlt },
      columnStyles: columnStyles||{},
      didDrawPage: ()=>{ drawHeader(); },
    });

    currentY = doc.lastAutoTable.finalY + 8;
    return currentY;
  }

  /* ── BUILD PDF ─────────────────────────────────────────────────────── */
  drawHeader();
  drawClientBand();

  let y = INFO_Y + INFO_H + 6;

  /* Summary cards */
  const summary = pdfSummary(report, ledger);
  y = drawSummaryCards(y, summary);

  /* Gold rule before tables */
  goldRule(doc, BODY_X, y, BODY_W, 0.5);
  y += 5;

  /* Tables */
  if(report==='all'||report==='silverSent')
    y = section('Silver Sent',
      ['Date','Weight','Purity','Final Wt.','Pair','Pair Price','Amount','Note'],
      pdfRows(ledger.silverSent, e=>[
        fmtDate(e.date), fmtG(e.weight), `${e.purity||0}%`,
        fmtG(e.finalWeight), pdfText(e.pair), fmtPdfINR(e.pairPrice),
        fmtPdfINR(e.amount), pdfText(e.note)
      ]),
      `Sent: ${fmtG(calcSilverSent(ledger))}  Purified: ${fmtG(calcSilverSentFinal(ledger))}  Amt: ${fmtPdfINR(calcAmountFromSent(ledger))}`,
      {0:{cellWidth:22},1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'},6:{halign:'right'},7:{cellWidth:'auto'}},
      y);

  if(report==='all'||report==='silverReceived')
    y = section('Silver Received',
      ['Date','Weight','Purity','Final Wt.','Note'],
      pdfRows(ledger.silverReceived, e=>[
        fmtDate(e.date), fmtG(e.weight), `${e.purity||0}%`, fmtG(e.finalWeight), pdfText(e.note)
      ]),
      `Received: ${fmtG(calcSilverReceived(ledger))}  Purified: ${fmtG(calcSilverReceivedFinal(ledger))}`,
      {0:{cellWidth:26},1:{halign:'right'},2:{halign:'right'},3:{halign:'right'}},
      y);

  if(report==='all'||report==='moneyReceive')
    y = section('Money Received',
      ['Date','Amount','Note'],
      pdfRows(ledger.moneyReceive, e=>[fmtDate(e.date), fmtPdfINR(e.amount), pdfText(e.note)]),
      `Total: ${fmtPdfINR(calcMoneyReceived(ledger))}`,
      {0:{cellWidth:30},1:{cellWidth:38,halign:'right'}},
      y);

  if(report==='all'||report==='expenses')
    y = section('Expenses',
      ['Date','Amount','Note'],
      pdfRows(ledger.expenses, e=>[fmtDate(e.date), fmtPdfINR(e.amount), pdfText(e.note)]),
      `Total: ${fmtPdfINR(calcExpenses(ledger))}`,
      {0:{cellWidth:30},1:{cellWidth:38,halign:'right'}},
      y);

  /* ── FOOTERS (all pages) ─────────────────────────────────────────── */
  const totalPages = doc.getNumberOfPages();
  for(let p=1; p<=totalPages; p++){
    doc.setPage(p);
    drawFooter(p, totalPages);
  }

  /* ── SAVE ────────────────────────────────────────────────────────── */
  const rangeSlug = fromDate||toDate ? `-${fromDate||'start'}-to-${toDate||'end'}` : '';
  doc.save(`${cleanPdfFilename(client.name)}-${report}-${year?year.year:'statement'}${rangeSlug}.pdf`);
}