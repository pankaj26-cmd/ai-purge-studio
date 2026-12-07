import io
import urllib.request
from PIL import Image

def test_flow():
    # 1. Create a simulated AI image
    im = Image.new("RGB", (200, 200), color=(80, 120, 200))
    buf = io.BytesIO()
    im.save(buf, format="JPEG")
    fake_ai = buf.getvalue() + b"<!-- c2pa manifest jumb trainedAlgorithmicMedia Software: DALL-E 3 -->"

    # 2. Test /api/inspect
    boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW"
    body = (
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="file"; filename="test.jpg"\r\n'
        "Content-Type: image/jpeg\r\n\r\n"
    ).encode("utf-8") + fake_ai + f"\r\n--{boundary}--\r\n".encode("utf-8")

    req = urllib.request.Request(
        "http://127.0.0.1:5000/api/inspect",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"}
    )
    with urllib.request.urlopen(req) as resp:
        print("[+] Inspect result:", resp.read().decode("utf-8"))

    # 3. Test /api/clean
    body_clean = (
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="file"; filename="test.jpg"\r\n'
        "Content-Type: image/jpeg\r\n\r\n"
    ).encode("utf-8") + fake_ai + (
        f"\r\n--{boundary}\r\n"
        'Content-Disposition: form-data; name="mode"\r\n\r\n'
        "stealth\r\n"
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="output_format"\r\n\r\n'
        "AUTO\r\n"
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="jpeg_quality"\r\n\r\n'
        "96\r\n"
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="crop_watermark"\r\n\r\n'
        "false\r\n"
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="watermark_margin"\r\n\r\n'
        "32\r\n"
        f"--{boundary}--\r\n"
    ).encode("utf-8")

    req_clean = urllib.request.Request(
        "http://127.0.0.1:5000/api/clean",
        data=body_clean,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"}
    )
    with urllib.request.urlopen(req_clean) as resp:
        cleaned_bytes = resp.read()
        print(f"[+] Clean response: status={resp.status}, size={len(cleaned_bytes)} bytes")
        print(f"[+] X-Clean-Status: {resp.headers.get('X-Clean-Status')}")
        print(f"[+] X-Clean-Actions: {resp.headers.get('X-Clean-Actions')}")

if __name__ == "__main__":
    test_flow()

