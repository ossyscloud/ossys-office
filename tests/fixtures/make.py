#!/usr/bin/env python3
"""Writes the two small decks the conversion test uses: deck.odp (OpenDocument) and deck.pptx (Office Open XML),
two slides each, a title and a line of text on each, written here from nothing (python3 -I make.py, in this directory).
The text is what the test looks for in the PDF."""
import zipfile, os

here = os.path.dirname(os.path.abspath(__file__))
SLIDES = [("OSSys Office", "First slide of the test deck"), ("Second slide", "Converted inside OSSys")]

def write_zip(path, members, stored_first=None):
    with zipfile.ZipFile(path, "w") as z:
        if stored_first:
            z.writestr(zipfile.ZipInfo(stored_first[0], (1980, 1, 1, 0, 0, 0)), stored_first[1], zipfile.ZIP_STORED)
        for name, data in members:
            z.writestr(zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0)), data, zipfile.ZIP_DEFLATED)

# ---- OpenDocument presentation ----
NS = ('xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" '
      'xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" '
      'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" '
      'xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" '
      'xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" '
      'xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" '
      'xmlns:presentation="urn:oasis:names:tc:opendocument:xmlns:presentation:1.0" '
      'office:version="1.3"')
pages = "".join(
    f'<draw:page draw:name="page{i+1}" draw:master-page-name="Default">'
    f'<draw:frame svg:x="2cm" svg:y="2cm" svg:width="24cm" svg:height="3cm"><draw:text-box>'
    f'<text:p text:style-name="Title">{t}</text:p></draw:text-box></draw:frame>'
    f'<draw:frame svg:x="2cm" svg:y="7cm" svg:width="24cm" svg:height="8cm"><draw:text-box>'
    f'<text:p>{b}</text:p></draw:text-box></draw:frame></draw:page>'
    for i, (t, b) in enumerate(SLIDES))
content = (f'<?xml version="1.0" encoding="UTF-8"?><office:document-content {NS}>'
           '<office:automatic-styles/><office:body><office:presentation>' + pages +
           '</office:presentation></office:body></office:document-content>')
styles = (f'<?xml version="1.0" encoding="UTF-8"?><office:document-styles {NS}><office:styles>'
          '<style:style style:name="Title" style:family="paragraph"><style:text-properties fo:font-size="36pt" fo:font-weight="bold"/></style:style>'
          '</office:styles><office:automatic-styles>'
          '<style:page-layout style:name="PM1"><style:page-layout-properties fo:page-width="28cm" fo:page-height="15.75cm" style:print-orientation="landscape"/></style:page-layout>'
          '</office:automatic-styles><office:master-styles>'
          '<style:master-page style:name="Default" style:page-layout-name="PM1"/></office:master-styles></office:document-styles>')
manifest = ('<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">'
            '<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.presentation"/>'
            '<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>'
            '<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>')
write_zip(os.path.join(here, "deck.odp"),
          [("content.xml", content), ("styles.xml", styles), ("META-INF/manifest.xml", manifest)],
          ("mimetype", "application/vnd.oasis.opendocument.presentation"))

# ---- Office Open XML presentation ----
P = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
CT = "application/vnd.openxmlformats-officedocument.presentationml"
def rels(items):
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + "".join(f'<Relationship Id="{i}" Type="{t}" Target="{g}"/>' for i, t, g in items) + '</Relationships>')
def sp(id_, name, x, y, cx, cy, text, size):
    return (f'<p:sp><p:nvSpPr><p:cNvPr id="{id_}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>'
            f'<p:txBody><a:bodyPr wrap="square"/><a:lstStyle/><a:p><a:r><a:rPr lang="en-GB" sz="{size}"/><a:t>{text}</a:t></a:r></a:p></p:txBody></p:sp>')
tree_head = '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'
theme = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Plain"><a:themeElements>'
         '<a:clrScheme name="Plain"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F1F1F"/></a:dk2><a:lt2><a:srgbClr val="EEEEEE"/></a:lt2>'
         + "".join(f'<a:accent{i}><a:srgbClr val="336699"/></a:accent{i}>' for i in range(1, 7)) +
         '<a:hlink><a:srgbClr val="0000FF"/></a:hlink><a:folHlink><a:srgbClr val="800080"/></a:folHlink></a:clrScheme>'
         '<a:fontScheme name="Plain"><a:majorFont><a:latin typeface="Liberation Sans"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>'
         '<a:minorFont><a:latin typeface="Liberation Sans"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>'
         '<a:fmtScheme name="Plain"><a:fillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' * 3 + '</a:fillStyleLst>'
         '<a:lnStyleLst>' + '<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>' * 3 + '</a:lnStyleLst>'
         '<a:effectStyleLst>' + '<a:effectStyle><a:effectLst/></a:effectStyle>' * 3 + '</a:effectStyleLst>'
         '<a:bgFillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>' * 3 + '</a:bgFillStyleLst></a:fmtScheme>'
         '</a:themeElements></a:theme>')
master = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster {P}>{tree_head}</p:spTree></p:cSld>'
          '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
          '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>')
layout = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout {P} type="blank">{tree_head}</p:spTree></p:cSld>'
          '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>')
members = []
for i, (t, b) in enumerate(SLIDES, 1):
    members.append((f"ppt/slides/slide{i}.xml",
                    f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld {P}>{tree_head}'
                    + sp(2, "Title", 685800, 457200, 10820400, 1143000, t, 4000)
                    + sp(3, "Body", 685800, 2286000, 10820400, 3429000, b, 2400)
                    + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>'))
    members.append((f"ppt/slides/_rels/slide{i}.xml.rels", rels([("rId1", f"{R}/slideLayout", "../slideLayouts/slideLayout1.xml")])))
types = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
         '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
         f'<Override PartName="/ppt/presentation.xml" ContentType="{CT}.presentation.main+xml"/>'
         f'<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="{CT}.slideMaster+xml"/>'
         f'<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="{CT}.slideLayout+xml"/>'
         '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
         + "".join(f'<Override PartName="/ppt/slides/slide{i}.xml" ContentType="{CT}.slide+xml"/>' for i in range(1, len(SLIDES) + 1)) + '</Types>')
presentation = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation {P}>'
                '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'
                + "".join(f'<p:sldId id="{255 + i}" r:id="rId{i + 1}"/>' for i in range(1, len(SLIDES) + 1)) +
                '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>')
pres_rels = rels([("rId1", f"{R}/slideMaster", "slideMasters/slideMaster1.xml")]
                 + [(f"rId{i + 1}", f"{R}/slide", f"slides/slide{i}.xml") for i in range(1, len(SLIDES) + 1)]
                 + [(f"rId{len(SLIDES) + 2}", f"{R}/theme", "theme/theme1.xml")])
members = [("[Content_Types].xml", types),
           ("_rels/.rels", rels([("rId1", f"{R}/officeDocument", "ppt/presentation.xml")])),
           ("ppt/presentation.xml", presentation), ("ppt/_rels/presentation.xml.rels", pres_rels),
           ("ppt/slideMasters/slideMaster1.xml", master),
           ("ppt/slideMasters/_rels/slideMaster1.xml.rels", rels([("rId1", f"{R}/slideLayout", "../slideLayouts/slideLayout1.xml"), ("rId2", f"{R}/theme", "../theme/theme1.xml")])),
           ("ppt/slideLayouts/slideLayout1.xml", layout),
           ("ppt/slideLayouts/_rels/slideLayout1.xml.rels", rels([("rId1", f"{R}/slideMaster", "../slideMasters/slideMaster1.xml")])),
           ("ppt/theme/theme1.xml", theme)] + members
write_zip(os.path.join(here, "deck.pptx"), members)

# ---- OpenDocument drawing (for Diagrams) and MathML (for Formula) ----
drawing = (f'<?xml version="1.0" encoding="UTF-8"?><office:document-content {NS}>'
           '<office:automatic-styles/><office:body><office:drawing><draw:page draw:name="page1" draw:master-page-name="Default">'
           '<draw:rect svg:x="2cm" svg:y="2cm" svg:width="8cm" svg:height="3cm"><text:p>OSSys Diagrams</text:p></draw:rect>'
           '<draw:ellipse svg:x="12cm" svg:y="6cm" svg:width="6cm" svg:height="4cm"><text:p>A box and an ellipse</text:p></draw:ellipse>'
           '</draw:page></office:drawing></office:body></office:document-content>')
write_zip(os.path.join(here, "sketch.odg"),
          [("content.xml", drawing), ("styles.xml", styles),
           ("META-INF/manifest.xml", manifest.replace("opendocument.presentation", "opendocument.graphics"))],
          stored_first=("mimetype", "application/vnd.oasis.opendocument.graphics"))
with open(os.path.join(here, "sum.mml"), "w") as f:
    f.write('<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>e</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup></mrow></math>\n')
