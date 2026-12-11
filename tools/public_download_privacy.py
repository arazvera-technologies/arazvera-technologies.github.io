#!/usr/bin/env python3
"""Sanitize public website download archives and verify linked résumé PDFs."""
from __future__ import annotations
import hashlib, io, json, re, zipfile
from pathlib import Path
import fitz
from docx import Document

ROOT = Path(__file__).resolve().parents[1]
DOWNLOADS = ROOT / "buyer-lab" / "downloads"
REPORT = DOWNLOADS / "public-download-privacy-audit.json"

LOCATION_RE = re.compile(r"(?i)\b(?:iran|iranian|tabriz|east\s+azerbaijan(?:\s+province)?|iran[- ]resident|iran[- ]based|resident\s+in\s+iran|based\s+in\s+iran)\b")
PAYMENT_RE = re.compile(r"(?i)\b(?:USDT|Tether|TronLink)\b|\bTRON\s+(?:TRC20|network|wallet)\b|\bcrypto(?:currency)?\s+(?:payment|settlement|asset)\b")
RATE_RE = re.compile(r"(?i)(?:\bUSD\s*\$?\s*\d[\d,]*(?:\s*(?:-|–|—|to)\s*\$?\d[\d,]*)?(?:\s*(?:/\s*h|per\s+hour|hourly))?|\$\s?\d[\d,]*(?:\s*(?:-|–|—|to)\s*\$?\d[\d,]*)?(?:\s*(?:/\s*h|per\s+hour|hourly))?)")
def has_sensitive(s):
    return bool(LOCATION_RE.search(s) or PAYMENT_RE.search(s) or RATE_RE.search(s))
def replacement(s):
    loc=bool(LOCATION_RE.search(s)); pay=bool(PAYMENT_RE.search(s)); rate=bool(RATE_RE.search(s))
    if loc and (pay or rate): return "Remote collaboration; legal and transaction eligibility is reviewed before engagement."
    if loc: return "Remote, written-first collaboration."
    if pay: return "Payment terms are subject to legal and provider eligibility review."
    if rate: return "Commercial terms are agreed after written scope review."
    return "Commercial and legal terms are agreed in writing after review."
def sanitize_text(s):
    out=[]; changed=False
    for line in s.splitlines():
        if has_sensitive(line):
            out.append(replacement(line)); changed=True
        else: out.append(line)
    return "\n".join(out)+("\n" if s.endswith("\n") else ""), changed
def sanitize_pdf_bytes(data):
    doc=fitz.open(stream=data,filetype="pdf"); changed=False
    for page in doc:
        redactions=[]
        for block in page.get_text("dict").get("blocks",[]):
            for line in block.get("lines",[]):
                value="".join(span.get("text","") for span in line.get("spans",[]))
                if value and has_sensitive(value):
                    rect=fitz.Rect(line["bbox"]) & page.rect
                    if rect.is_empty: continue
                    redactions.append((rect,replacement(value)))
                    page.add_redact_annot(rect,fill=(1,1,1),cross_out=False); changed=True
        if redactions:
            page.apply_redactions()
            for rect, repl in redactions:
                if rect.width<90 or rect.height<6: continue
                for size in (6.0,5.0,4.0):
                    if page.insert_textbox(rect,repl,fontsize=size,fontname="helv",color=(0,0,0),overlay=True)>=0: break
    if not changed:
        doc.close(); return data,False
    out=doc.tobytes(garbage=4,deflate=True,clean=True); doc.close()
    return out,True
def sanitize_docx_bytes(data):
    doc=Document(io.BytesIO(data)); changed=False
    def paragraphs():
        for p in doc.paragraphs: yield p
        def walk(table):
            for row in table.rows:
                for cell in row.cells:
                    for p in cell.paragraphs: yield p
                    for nested in cell.tables: yield from walk(nested)
        for table in doc.tables: yield from walk(table)
        for section in doc.sections:
            for part in (section.header,section.footer,section.first_page_header,section.first_page_footer):
                for p in part.paragraphs: yield p
                for table in part.tables: yield from walk(table)
    seen=set()
    for p in paragraphs():
        if id(p._p) in seen: continue
        seen.add(id(p._p))
        if p.text and has_sensitive(p.text):
            p.text=replacement(p.text); changed=True
    if not changed: return data,False
    out=io.BytesIO(); doc.save(out); return out.getvalue(),True
def scan_pdf(data):
    with fitz.open(stream=data,filetype="pdf") as doc:
        return "\n".join(p.get_text() for p in doc)
def scan_docx(data):
    doc=Document(io.BytesIO(data)); chunks=[p.text for p in doc.paragraphs]
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells: chunks.extend(p.text for p in cell.paragraphs)
    return "\n".join(chunks)
def sanitize_zip_bytes(data, archive_name):
    src=zipfile.ZipFile(io.BytesIO(data),"r"); out=io.BytesIO(); changed=[]
    with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_DEFLATED) as dst:
        for info in src.infolist():
            raw=src.read(info.filename); ext=Path(info.filename).suffix.lower()
            if ext in {".pdf"}:
                raw,did=sanitize_pdf_bytes(raw)
            elif ext==".docx":
                raw,did=sanitize_docx_bytes(raw)
            elif ext in {".md",".txt"}:
                value=raw.decode("utf-8","replace"); value,did=sanitize_text(value); raw=value.encode("utf-8")
            else:
                did=False
            if did: changed.append(info.filename)
            dst.writestr(info,raw)
    src.close()
    return out.getvalue(),changed
def main():
    changed=[]; scanned=[]; remaining=[]
    # Replace the three separately hosted résumé PDFs with the already-audited
    # copies from the engineering portfolio branch checked out by the workflow.
    portfolio=ROOT/"portfolio"
    copies={
      "ARAZVERA_Engineering_Evidence_Dossier_20261118.pdf":"resumes/ARAZVERA_Engineering_Evidence_Dossier_20261118.pdf",
      "ARAZVERA_Yashar_Rastgookhiavi_Backend_API_CV_20261118.pdf":"resumes/ARAZVERA_Yashar_Rastgookhiavi_Backend_API_CV_20261118.pdf",
      "ARAZVERA_Yashar_Rastgookhiavi_Data_Integration_CV_20261118.pdf":"resumes/ARAZVERA_Yashar_Rastgookhiavi_Data_Integration_CV_20261118.pdf",
    }
    for dest, source in copies.items():
        src=portfolio/source; target=DOWNLOADS/dest
        if not src.is_file(): raise RuntimeError(f"Missing audited portfolio source: {source}")
        target.write_bytes(src.read_bytes()); changed.append(f"buyer-lab/downloads/{dest} (copied audited source)")
    # Sanitize all public ZIP download bundles, including embedded PDFs/DOCX/TXT/MD.
    for path in sorted(DOWNLOADS.glob("*.zip")):
        data=path.read_bytes(); new_data, entries=sanitize_zip_bytes(data,path.name)
        if entries:
            path.write_bytes(new_data); changed.extend(f"{path.relative_to(ROOT).as_posix()}::{entry}" for entry in entries)
        scanned.append(path.relative_to(ROOT).as_posix())
    # Scan all standalone downloadable documents.
    for path in sorted(DOWNLOADS.iterdir()):
        if not path.is_file() or path.suffix.lower() not in {".pdf",".docx",".md",".txt"}: continue
        data=path.read_bytes(); ext=path.suffix.lower()
        if ext==".pdf": text=scan_pdf(data)
        elif ext==".docx": text=scan_docx(data)
        else: text=data.decode("utf-8","replace")
        if has_sensitive(text): remaining.append(path.relative_to(ROOT).as_posix())
    # Check every archive after rewriting.
    for path in sorted(DOWNLOADS.glob("*.zip")):
        with zipfile.ZipFile(path,"r") as z:
            for name in z.namelist():
                raw=z.read(name); ext=Path(name).suffix.lower()
                if ext==".pdf": text=scan_pdf(raw)
                elif ext==".docx": text=scan_docx(raw)
                elif ext in {".md",".txt"}: text=raw.decode("utf-8","replace")
                else: continue
                if has_sensitive(text): remaining.append(f"{path.name}::{name}")
    # Rebuild checksums for all public ZIP bundles.
    checksum_lines=["# SHA-256 — public source-free proof bundles (privacy-reviewed 11 December 2026)",
                    "# ZIPs are synthetic/demo evidence, NOT private product source."]
    for path in sorted(DOWNLOADS.glob("*.zip")):
        checksum_lines.append(f"{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.name}")
    (DOWNLOADS/"CHECKSUMS.txt").write_text("\n".join(checksum_lines)+"\n",encoding="utf-8")
    # Product-store preview pages intentionally retain their planned USDT/TRON
    # payment labels; this audit hides personal location and freelance rates,
    # not the separately specified product-store payment roadmap.
    for path in ROOT.rglob("*"):
        if not path.is_file() or ".git" in path.parts or path.suffix.lower() not in {".html",".json"}: continue
        value=path.read_text(encoding="utf-8",errors="replace")
        if LOCATION_RE.search(value): remaining.append(path.relative_to(ROOT).as_posix())
    report={"status":"PASS" if not remaining else "BLOCKED","scanned_archives":scanned,
            "changed_files":sorted(set(changed)),"remaining_findings":sorted(set(remaining)),
            "checksums":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in DOWNLOADS.glob("*.zip")}}
    REPORT.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"status":report["status"],"archives":len(scanned),"changed":len(changed),"remaining":len(remaining)}))
    if remaining:
        for item in remaining: print("BLOCKED:",item)
        raise SystemExit(1)
if __name__=="__main__": main()
