from PIL import Image, ImageDraw
import io

im = Image.new("RGB", (600, 600), color=(25, 30, 45))
draw = ImageDraw.Draw(im)

for i in range(10):
    draw.ellipse([50 + i*15, 50 + i*15, 550 - i*15, 550 - i*15], outline=(100 + i*15, 120, 240 - i*10), width=4)

draw.text((180, 280), "AI Generated Artwork", fill=(255, 255, 255))
draw.text((150, 320), "With C2PA & SynthID Markers", fill=(180, 200, 255))

buf = io.BytesIO()
im.save(buf, format="JPEG", quality=95)
data = buf.getvalue()

xmp_c2pa = (
    b'<x:xmpmeta xmlns:x="adobe:ns:meta/">'
    b'<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
    b'<rdf:Description rdf:about="" '
    b'xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" '
    b'xmlns:dc="http://purl.org/dc/elements/1.1/" '
    b'xmlns:c2pa="http://c2pa.org/manifest/">'
    b'<Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</Iptc4xmpExt:DigitalSourceType>'
    b'<dc:creator><rdf:Seq><rdf:li>ChatGPT DALL-E 3</rdf:li></rdf:Seq></dc:creator>'
    b'<c2pa:manifest>jumb:c2pa:urn:uuid:88a7c140-5e34-4537-8f55-70339d1b0922</c2pa:manifest>'
    b'</rdf:Description>'
    b'</rdf:RDF>'
    b'</x:xmpmeta>'
)

with open("sample_ai_image.jpg", "wb") as f:
    f.write(data + xmp_c2pa)

print("Created sample_ai_image.jpg successfully!")

