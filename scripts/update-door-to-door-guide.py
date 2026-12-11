"""Add the desktop estimate workflow to the existing, approved field guide.

Usage: python update-door-to-door-guide.py ORIGINAL_PDF OUTPUT_PDF
Requires reportlab and pypdf. Keeps the original artwork and six field pages.
"""
import io
import sys
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph

W, H = 960, 540
GREEN = HexColor('#123b18')
INK = HexColor('#173016')
ACCENT = HexColor('#2f8714')
MUTED = HexColor('#536450')
PALE = HexColor('#f3f7ef')
LINE = HexColor('#d7e2d2')


def para(c, text, x, y, width, size=14, color=INK, bold=False):
    style = ParagraphStyle('body', fontName='Helvetica-Bold' if bold else 'Helvetica',
                           fontSize=size, leading=size * 1.35, textColor=color)
    p = Paragraph(text, style)
    _, height = p.wrap(width, H)
    p.drawOn(c, x, H-y-height)
    return y+height


def rect(c, x, y, w, h, color):
    c.setFillColor(color)
    c.rect(x, H-y-h, w, h, fill=1, stroke=0)


def heading(c, eyebrow, title, intro):
    rect(c, 0, 0, W, H, white)
    para(c, eyebrow, 46, 25, 860, 11, ACCENT, True)
    para(c, title, 46, 55, 865, 30, GREEN, True)
    para(c, intro, 46, 105, 860, 15, MUTED)


def step(c, n, title, body, x, y, width=406):
    para(c, f'{n:02}', x, y, 30, 15, ACCENT, True)
    para(c, title, x+40, y, width-40, 16, INK, True)
    return para(c, body, x+40, y+27, width-40, 13, MUTED)


def footer(c, n):
    c.setStrokeColor(LINE)
    c.line(46, 34, 914, 34)
    para(c, 'PESTFLOW | FIELD GUIDE', 46, 513, 400, 8, MUTED)
    para(c, f'{n:02} / 10', 870, 513, 60, 8, MUTED)


def supplements():
    out = io.BytesIO()
    c = canvas.Canvas(out, pagesize=(W, H))
    heading(c, 'START HERE / DESKTOP ESTIMATES', 'Knock. Send an estimate. Set the follow-up.',
            'For each interested household, use PestFlow to send a clear proposal while the conversation is fresh.')
    rect(c, 46, 149, 868, 49, PALE)
    para(c, '<b>No booked job needed.</b> Select Manual / lead to prepare an estimate for a prospect. '
         'If scope or price is unclear, agree on an inspection or callback first.', 60, 160, 839, 13)
    step(c, 1, 'Open Estimates on desktop',
         'Sign in at app.pestflow.org on your computer. Click <b>Estimates</b>, then <b>New estimate</b> '
         '(or <b>Create estimate</b>).', 46, 222)
    step(c, 2, 'Select the customer or Manual / lead',
         'Choose an existing customer, or select <b>Manual / lead</b>. Enter the homeowner\'s name and '
         'confirmed email. Record the address, pest concern and agreed callback in your lead notes.', 46, 338)
    step(c, 3, 'Write and save the proposal',
         'Give it a clear title. Set the service, included work, price, visits and any applicable tax. '
         'Check the preview, then click <b>Save estimate</b>.', 508, 222)
    step(c, 4, 'Preview the PDF, then send',
         'In the saved estimate row, open <b>PDF</b> and check the customer, scope and price. '
         'Click <b>Send email</b>. Confirm success and note the send time. Use <b>Resend email</b> when needed.', 508, 338)
    footer(c, 2)
    c.showPage()

    heading(c, 'START HERE / OPENS AND FOLLOW-UP', 'Keep the estimate moving after the knock.',
            'Check available email activity, then follow up until you have a clear response or next action.')
    step(c, 1, 'Check the send and delivery',
         'Return to <b>Estimates</b> and find the prospect. Confirm the estimate was sent. '
         'For delivery history, open <b>Services &gt; Email Activity</b> '
         '(Services may be under <b>More</b>). Match the recipient, subject and send time.', 46, 161)
    step(c, 2, 'Use open activity carefully',
         'PestFlow can record email opens and clicks where tracking is available. '
         'Email Activity shows an <b>Opened / clicked</b> total. An aggregate total does not prove '
         'that this prospect opened this estimate.', 46, 302)
    step(c, 3, 'No open recorded? Follow up',
         'Keep following up at the agreed intervals. Confirm the email address, ask them to check spam, '
         'and use <b>Resend email</b> if they need it. If no per-estimate open is visible, '
         'use a direct reply or agreed callback instead of guessing.', 508, 161)
    step(c, 4, 'Opened? Ask for the next step',
         'Ask about the scope, price or visit timing. Record accepted, declined, or the next callback. '
         'When ready, confirm the agreement and schedule in <b>Customer Intake</b>. '
         'Honor a request to stop contact.', 508, 302)
    rect(c, 46, 441, 868, 47, PALE)
    para(c, '<b>Read the signal correctly:</b> an email open can be automatic; it does not prove the PDF '
         'was read or the estimate accepted. <b>Open value</b> in Estimates means pipeline value, not email opens.',
         60, 450, 838, 12)
    footer(c, 3)
    c.showPage()

    heading(c, 'START HERE / FILLABLE FOLLOW-UP FORM', 'One interested household. One next action.',
            'Fill this in on desktop or print a copy. Update it after each estimate send, reply or callback.')
    form = c.acroForm
    def field(name, label, x, y, w, h=29):
        para(c, label, x, y, w, 10, MUTED, True)
        form.textfield(name=name, tooltip=label, x=x, y=H-y-20-h, width=w, height=h,
                       borderWidth=0.8, borderColor=LINE, fillColor=PALE, textColor=INK,
                       fontName='Helvetica', fontSize=11, forceBorder=True)
    field('homeowner', 'HOMEOWNER / COMPANY', 46, 155, 270)
    field('address', 'SERVICE ADDRESS', 338, 155, 576)
    field('email', 'CONFIRMED EMAIL', 46, 224, 270)
    field('phone_permission', 'PHONE / PERMISSION TO FOLLOW UP', 338, 224, 270)
    field('concern', 'PEST CONCERN / SCOPE', 630, 224, 284)
    field('estimate', 'ESTIMATE TITLE / REFERENCE', 46, 293, 270)
    field('sent', 'SENT / RESENT AT', 338, 293, 270)
    field('activity', 'OPEN / CLICK EVIDENCE OR UNKNOWN', 630, 293, 284)
    field('outcome', 'LATEST REPLY / OUTCOME', 46, 362, 270)
    field('owner', 'FOLLOW-UP OWNER', 338, 362, 270)
    field('next', 'EXACT NEXT ACTION / DATE / TIME', 630, 362, 284)
    para(c, '<b>Before leaving:</b> "May I email the estimate to [address] and follow up at [time]?" '
         'If no estimate is ready, record the inspection or callback instead. '
         'No open activity can exist for an estimate that has not been sent.', 46, 442, 868, 12, MUTED)
    footer(c, 4)
    c.showPage()
    c.save()
    out.seek(0)
    return PdfReader(out)


def overlay(page_number, cover=False):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(W, H))
    # Original artwork has a dark green gradient. Cover only its page counter.
    rect(c, 866, 510, 52, 20, HexColor('#194811'))
    para(c, f'{page_number:02} / 10', 890, 515, 55, 7, white)
    if cover:
        rect(c, 43, 311, 500, 158, HexColor('#10330d'))
        para(c, 'Go door-to-door. Send PestFlow estimates.<br/>Check activity and follow up.',
             46, 322, 485, 17, white, True)
        para(c, 'START HERE: Desktop steps p. 2 | Opens &amp; follow-up p. 3<br/>Fillable lead form p. 4 | Route and doorstep guide pp. 5-10',
             46, 397, 485, 12, HexColor('#a9db8f'))
    c.save()
    buf.seek(0)
    return PdfReader(buf).pages[0]


def main():
    source, target = map(Path, sys.argv[1:3])
    original = PdfReader(source)
    assert len(original.pages) == 7, 'Expected the approved seven-page guide'
    writer = PdfWriter()
    writer.add_page(original.pages[0])
    writer.pages[0].merge_page(overlay(1, True))
    writer.append(supplements())
    for n, page in enumerate(original.pages[1:], 5):
        writer.add_page(page)
        writer.pages[-1].merge_page(overlay(n))
    writer.add_metadata({'/Title': 'PestFlow Door-to-Door Field Guide - Desktop Estimates and Follow-Up',
                         '/Author': 'PestFlow', '/Subject': 'Updated December 10, 2026'})
    for title, page in [('Start here', 0), ('Desktop: send an estimate', 1),
                        ('Opens and follow-up', 2), ('Fillable lead form', 3),
                        ('Route, conversation and handoff', 4)]:
        writer.add_outline_item(title, page)
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open('wb') as f:
        writer.write(f)
    check = PdfReader(target)
    assert len(check.pages) == 10
    assert len(check.get_fields() or {}) == 11
    print(f'Wrote {target}: 10 pages, 11 fillable fields')


if __name__ == '__main__':
    main()
