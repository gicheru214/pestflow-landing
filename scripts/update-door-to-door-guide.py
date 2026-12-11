"""Add the desktop estimate workflow to the existing, approved field guide.

Usage: python update-door-to-door-guide.py ORIGINAL_PDF OUTPUT_PDF
Requires reportlab and pypdf. Keeps the original artwork and six field pages, with three practical sales pages.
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
TOTAL = 12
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
    para(c, f'{n:02} / {TOTAL}', 870, 513, 60, 8, MUTED)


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
    rect(c, 46, 447, 868, 42, PALE)
    para(c, '<b>After sending:</b> follow up at the agreed time. Check Services &gt; Email Activity where available. An open can be automatic; it is not acceptance. Open value means pipeline value. If individual open evidence is unavailable, ask directly.', 60, 453, 838, 11)
    footer(c, 2)
    c.showPage()

    heading(c, 'START HERE / FILLABLE FOLLOW-UP FORM', 'One interested household. One next action.',
            'Fill this in on desktop or print a copy. Use it for a proposal, an inspection request, or a promised callback.')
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
    field('estimate', 'PROPOSAL / INSPECTION / REFERENCE', 46, 293, 270)
    field('sent', 'SENT / RESENT AT', 338, 293, 270)
    field('activity', 'CUSTOMER CONCERN / DECISION', 630, 293, 284)
    field('outcome', 'LATEST REPLY / OUTCOME', 46, 362, 270)
    field('owner', 'FOLLOW-UP OWNER', 338, 362, 270)
    field('next', 'EXACT NEXT ACTION / DATE / TIME', 630, 362, 284)
    para(c, '<b>Before leaving:</b> agree on who will contact the homeowner, through which channel, and at what time. Record a clear next action even when the household is not ready to buy.', 46, 442, 868, 12, MUTED)
    footer(c, 3)
    c.showPage()
    c.save()
    out.seek(0)
    return PdfReader(out)


def reading(c, label, url, y=480):
    para(c, f'Further reading: <a href="{url}" color="#2f8714">{label}</a>',
         46, y, 866, 9, MUTED)


def neighborhood_pages():
    out = io.BytesIO()
    c = canvas.Canvas(out, pagesize=(W, H))
    heading(c, 'FIELD PLAYBOOK / CHOOSE THE NEIGHBORHOOD',
            'Choose a pocket you can win and service.',
            'Test a small, connected group of occupied streets before spreading across a whole town.')
    step(c, 1, 'Start beside work you already do',
         'Mark current customers and recurring service days. Prioritize nearby streets that fit the same '
         'technician, service type and realistic arrival window. Check actual road access, not just distance on a map.', 46, 163)
    step(c, 2, 'Test new subdivisions thoughtfully',
         'New residents may welcome a local introduction and guidance on regional pests. Ask what coverage '
         'they already have, including builder-arranged service. Favor occupied homes and public access; '
         'a new development is a hypothesis to test, not a guaranteed winner.', 46, 304)
    step(c, 3, 'Match the offer to the actual home',
         'Ask about observed pests and current service. For lawn or other home services, ask about the '
         'specific maintenance need. Choose a service you can deliver well; avoid assuming every home '
         'needs the same package.', 508, 163)
    step(c, 4, 'Compare two small test areas',
         'Give each a similar amount of canvassing time. Record conversations, qualified callbacks, '
         'completed first visits and extra service miles. Include established neighborhoods in the test; '
         'compare the work you keep, not just doors knocked.', 508, 304)
    reading(c, 'NPMA: regional pest needs when moving to a new home',
            'https://www.pestworld.org/multimedia-center/press-releases/moving-across-state-lines-which-pests-to-expect-in-your-new-home/')
    footer(c, 10)
    c.showPage()

    heading(c, 'FIELD PLAYBOOK / WIN THE BLOCK', 'Sell the next stop close to the last one.',
            'Nearby customers can mean fewer miles, lower fuel use and more of the day spent doing jobs.')
    step(c, 1, 'Expand around a real service stop',
         'After a good visit, ask for a nearby introduction. With permission, use a yard sign or leave a '
         'useful card. Work adjacent streets before opening a distant pocket. Never name a customer '
         'or claim a neighbor signed up without permission.', 46, 160)
    step(c, 2, 'Give the neighborhood a service day',
         'Offer the days and windows your route can actually support. Group compatible recurring visits '
         'when customers agree. Keep time for travel, gates, setup and callbacks; a full calendar '
         'is not the same as a workable route.', 46, 299)
    rect(c, 508, 160, 406, 271, PALE)
    para(c, 'ILLUSTRATION / EIGHT SERVICE STOPS', 526, 177, 365, 10, ACCENT, True)
    para(c, 'Seven between-stop drives', 526, 204, 365, 22, GREEN, True)
    para(c, 'Scattered: 7 x 15 minutes = <b>105 minutes</b><br/>'
         'Clustered: 7 x 5 minutes = <b>35 minutes</b>', 526, 246, 365, 15)
    para(c, '70 minutes recovered', 526, 310, 365, 27, GREEN, True)
    para(c, 'That could create room for one 45-minute visit plus a buffer. '
         'It is capacity, not a guaranteed extra booking. First and last drives are excluded.',
         526, 357, 365, 12, MUTED)
    para(c, '<b>Measure the saving:</b> track total route miles, gallons used and service hours. '
         'Price distant work for its real travel cost; do not discount away the benefit of a tighter route.',
         46, 446, 866, 12, MUTED)
    reading(c, 'PestPac: group nearby visits to reduce windshield time',
            'https://www.pestpac.com/blog/pest-control-routing-optimization-guide', 483)
    footer(c, 11)
    c.showPage()

    heading(c, 'FIELD PLAYBOOK / TRUST AND A WEEKLY SCORECARD',
            'Leave a useful impression. Keep the right work.',
            'A good route grows through clear promises, completed service and households that want you back.')
    step(c, 1, 'Ask for a short conversation',
         'Identify yourself and your company, then ask if now is a good time. Stand back from the door. '
         'Respect signs and a clear no. If they are busy, ask whether they want one specific callback '
         'rather than repeatedly knocking.', 46, 160)
    step(c, 2, 'Inspect before promising a fix',
         'Ask what they saw, where, when and what has already been tried. Offer an appropriate inspection '
         'and one useful prevention tip. Describe scope, price, visit frequency and exclusions clearly. '
         'Do not diagnose an infestation from the sidewalk.', 46, 304)
    step(c, 3, 'Handle hesitation without pressure',
         '<b>Already have a provider?</b> Ask what is working and whether anything is missing. '
         '<b>Need to think?</b> Leave clear written details and agree on a follow-up. '
         '<b>Ready?</b> Confirm service capacity and preparation before promising a date.', 508, 160)
    step(c, 4, 'Review each pocket once a week',
         'Count conversations, qualified next steps, completed first visits, cancellations and accounts '
         'still active after 30 days. Compare canvassing hours, acquisition cost and service miles per '
         'stop. Return to pockets that produce serviceable customers, not just signatures.', 508, 304)
    reading(c, 'UF/IFAS: inspections, clear service terms and prevention advice',
            'https://ask.ifas.ufl.edu/publication/IN1269')
    footer(c, 12)
    c.showPage()
    c.save()
    out.seek(0)
    return PdfReader(out)


def overlay(page_number, cover=False):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(W, H))
    # Original artwork has a dark green gradient. Cover only its page counter.
    rect(c, 866, 510, 52, 20, HexColor('#194811'))
    para(c, f'{page_number:02} / {TOTAL}', 890, 515, 55, 7, white)
    if cover:
        rect(c, 43, 311, 500, 158, HexColor('#10330d'))
        para(c, 'Choose the right streets. Win nearby homes.<br/>Build a route worth servicing.',
             46, 322, 485, 17, white, True)
        para(c, 'Desktop steps p. 2 | Fillable lead form p. 3<br/>Field guide pp. 4-9 | Neighborhood sales playbook pp. 10-12',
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
    for n, page in enumerate(original.pages[1:], 4):
        writer.add_page(page)
        writer.pages[-1].merge_page(overlay(n))
    writer.append(neighborhood_pages())
    writer.add_metadata({'/Title': 'PestFlow Door-to-Door Field Guide - Neighborhood Sales and Route Density',
                         '/Author': 'PestFlow', '/Subject': 'Updated December 11, 2026'})
    for title, page in [('Start here', 0), ('Desktop: send an estimate', 1),
                        ('Fillable lead form', 2), ('Route, conversation and handoff', 3),
                        ('Choose neighborhoods', 9), ('Build route density', 10),
                        ('Earn trust and measure results', 11)]:
        writer.add_outline_item(title=title, page_number=page)
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open('wb') as f:
        writer.write(f)
    check = PdfReader(target)
    assert len(check.pages) == TOTAL
    assert len(check.get_fields() or {}) == 11
    print(f'Wrote {target}: 12 pages, 11 fillable fields')


if __name__ == '__main__':
    main()
