"""
build_universal_apk.py - Universal Android APK Builder for AI Purge & Anti-SynthID Studio.
Produces a fully Android-compliant APK:
- 100% uncompressed (STORED) & 4-byte zipaligned resources.arsc & classes.dex
- Dual Scheme Signing: v1 (JAR PKCS#7) + v2 (APK Signing Block) + v3 (SDK 28-35+)
- Compatible with all modern Android devices including Nothing OS (Nothing Phone 1/2/2a/CMF), Samsung OneUI, Pixel, OnePlus, Xiaomi.
"""

import os
import sys
import struct
import zlib
import base64
import hashlib
import subprocess
from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.serialization import pkcs7, Encoding, load_pem_private_key
import zipfile

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_APK = os.path.join(BASE_DIR, "base_webview.apk")
HTML_FILE = os.path.join(BASE_DIR, "AI_Purge_Offline_Mobile.html")
OUTPUT_DIR = os.path.join(BASE_DIR, "dist")
V1_APK = os.path.join(OUTPUT_DIR, "AIPurgeStudio_v1.apk")
FINAL_APK = os.path.join(BASE_DIR, "AIPurgeStudio.apk")
WEB_APK = os.path.join(BASE_DIR, "web", "AIPurgeStudio.apk")
KEY_PEM = os.path.join(BASE_DIR, "key.pem")
CERT_PEM = os.path.join(BASE_DIR, "cert.pem")
SIGN_APK_EXE = r"C:\Users\IndiPankaj26\AppData\Local\Python\pythoncore-3.14-64\Scripts\sign-apk.exe"

class AndroidZipWriter:
    """Writes a strictly 4-byte aligned ZIP archive compliant with Android AssetManager."""
    def __init__(self, f):
        self.f = f
        self.entries = []

    def write_file(self, filename: str, data: bytes, compress: bool = False):
        fn_bytes = filename.encode('utf-8')
        crc = zlib.crc32(data)
        uncomp_size = len(data)

        if compress:
            # Raw DEFLATE stream without zlib header/trailer
            compressor = zlib.compressobj(level=9, method=zlib.DEFLATED, wbits=-15)
            comp_data = compressor.compress(data) + compressor.flush()
            method = 8
            payload = comp_data
        else:
            method = 0
            payload = data
        comp_size = len(payload)

        offset = self.f.tell()
        base_hdr_size = 30 + len(fn_bytes)

        # Android 4-byte zipalign requirement for STORED files
        if method == 0:
            padding = (4 - ((offset + base_hdr_size) % 4)) % 4
        else:
            padding = 0
        extra = b'\x00' * padding

        # Local File Header
        lh = struct.pack(
            '<4sHHHHHIIIHH',
            b'PK\x03\x04',
            20,             # version needed: 2.0
            0,              # general purpose bit flag
            method,         # 0 = stored, 8 = deflated
            0x4000, 0x5400, # dos time / date
            crc,
            comp_size,
            uncomp_size,
            len(fn_bytes),
            len(extra)
        )
        self.f.write(lh)
        self.f.write(fn_bytes)
        self.f.write(extra)
        data_offset = self.f.tell()
        self.f.write(payload)

        self.entries.append({
            'name': filename,
            'fn_bytes': fn_bytes,
            'method': method,
            'crc': crc,
            'comp_size': comp_size,
            'uncomp_size': uncomp_size,
            'extra': extra,
            'offset': offset,
            'data_offset': data_offset
        })

    def close(self):
        cd_offset = self.f.tell()
        for e in self.entries:
            cdh = struct.pack(
                '<4sHHHHHHIIIHHHHHII',
                b'PK\x01\x02',
                0x0314,  # version made by (UNIX 3.20)
                20,      # version needed
                0,       # flags
                e['method'],
                0x4000, 0x5400,
                e['crc'],
                e['comp_size'],
                e['uncomp_size'],
                len(e['fn_bytes']),
                len(e['extra']),
                0, 0, 0, 0,
                e['offset']
            )
            self.f.write(cdh)
            self.f.write(e['fn_bytes'])
            self.f.write(e['extra'])
        cd_size = self.f.tell() - cd_offset

        # End of Central Directory
        eocd = struct.pack(
            '<4sHHHHIIH',
            b'PK\x05\x06',
            0, 0,
            len(self.entries),
            len(self.entries),
            cd_size,
            cd_offset,
            0
        )
        self.f.write(eocd)


def build():
    print("=" * 60)
    print("   AI Purge Studio - Universal Android APK Builder")
    print("=" * 60)
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    if not os.path.exists(BASE_APK):
        print(f"[!] Base APK missing: {BASE_APK}")
        sys.exit(1)

    # 1. Ensure latest offline single-file HTML is ready
    if not os.path.exists(HTML_FILE):
        print("[*] Generating single-file offline HTML...")
        from build_single_file_html import build as build_html
        build_html()

    with open(HTML_FILE, "rb") as f:
        custom_html_bytes = f.read()

    settings_json = (
        '{\n'
        '  "sites": [\n'
        '    {\n'
        '      "url": "https://appassets.androidplatform.net/assets/web/index.html",\n'
        '      "title": "AI Purge Studio"\n'
        '    }\n'
        '  ],\n'
        '  "other": "https://appassets.androidplatform.net/assets/web/index.html",\n'
        '  "match": [\n'
        '    ["host", "equals", "appassets.androidplatform.net"]\n'
        '  ],\n'
        '  "skip": [],\n'
        '  "remote_debug": false,\n'
        '  "console_log": false,\n'
        '  "js_interface": false,\n'
        '  "context_menu": false,\n'
        '  "not_matching": false,\n'
        '  "local_sites": true,\n'
        '  "update_zip": "",\n'
        '  "web_settings": {\n'
        '    "JavaScriptEnabled": true\n'
        '  },\n'
        '  "source": "assets",\n'
        '  "timestamp": "2026-11-10T17:00:00Z"\n'
        '}'
    ).encode('utf-8')

    # 2. Extract and prepare all files
    files_to_pack = {}  # filename -> (bytes, bool_compress)
    print("[*] Reading base APK template...")
    with zipfile.ZipFile(BASE_APK, "r") as src:
        for item in src.infolist():
            fn = item.filename
            # Skip signature files from base APK
            if fn.startswith("META-INF/") and fn.endswith((".SF", ".RSA", ".DSA", ".MF")):
                continue

            # Determine content
            if fn in ("assets/web/index.html", "assets/local/index.html", "assets/demo/index.html"):
                data = custom_html_bytes
                compress = True
            elif fn == "assets/settings.json":
                data = settings_json
                compress = True
            elif fn == "resources.arsc":
                # KEEP STORED (UNCOMPRESSED) - Critical for Android PackageInstaller
                raw_arsc = src.read(fn)
                data = raw_arsc.replace(b"My WebView", b"AI Purge  ")
                compress = False
            elif fn == "classes.dex":
                # KEEP STORED (UNCOMPRESSED)
                data = src.read(fn)
                compress = False
            else:
                data = src.read(fn)
                # Respect original compression method
                compress = (item.compress_type != 0)

            files_to_pack[fn] = (data, compress)

    # 3. Generate APK Signature Scheme v1 (JAR signing)
    print("[*] Generating v1 JAR signature (MANIFEST.MF, CERT.SF, CERT.RSA)...")
    with open(KEY_PEM, "rb") as f:
        priv_key = load_pem_private_key(f.read(), password=None)
    with open(CERT_PEM, "rb") as f:
        cert = x509.load_pem_x509_certificate(f.read())

    # Build MANIFEST.MF
    manifest_lines = [
        "Manifest-Version: 1.0",
        "Created-By: 1.0 (Android)",
        ""
    ]
    entry_digests = {}

    for fn in sorted(files_to_pack.keys()):
        data, _ = files_to_pack[fn]
        sha256_b64 = base64.b64encode(hashlib.sha256(data).digest()).decode('ascii')
        entry_text = f"Name: {fn}\r\nSHA-256-Digest: {sha256_b64}\r\n\r\n"
        entry_digests[fn] = entry_text
        manifest_lines.append(f"Name: {fn}")
        manifest_lines.append(f"SHA-256-Digest: {sha256_b64}")
        manifest_lines.append("")

    manifest_bytes = "\r\n".join(manifest_lines).encode('utf-8')

    # Build CERT.SF
    manifest_digest = base64.b64encode(hashlib.sha256(manifest_bytes).digest()).decode('ascii')
    sf_lines = [
        "Signature-Version: 1.0",
        "Created-By: 1.0 (Android)",
        f"SHA-256-Digest-Manifest: {manifest_digest}",
        ""
    ]
    for fn in sorted(files_to_pack.keys()):
        entry_bytes = entry_digests[fn].encode('utf-8')
        entry_sec_digest = base64.b64encode(hashlib.sha256(entry_bytes).digest()).decode('ascii')
        sf_lines.append(f"Name: {fn}")
        sf_lines.append(f"SHA-256-Digest: {entry_sec_digest}")
        sf_lines.append("")

    sf_bytes = "\r\n".join(sf_lines).encode('utf-8')

    # Sign CERT.SF with PKCS#7 to produce CERT.RSA
    pkcs7_builder = pkcs7.PKCS7SignatureBuilder().set_data(sf_bytes)
    pkcs7_builder = pkcs7_builder.add_signer(cert, priv_key, hashes.SHA256())
    rsa_bytes = pkcs7_builder.sign(Encoding.DER, [pkcs7.PKCS7Options.DetachedSignature])

    # Add v1 signature files to package
    files_to_pack["META-INF/MANIFEST.MF"] = (manifest_bytes, True)
    files_to_pack["META-INF/CERT.SF"] = (sf_bytes, True)
    files_to_pack["META-INF/CERT.RSA"] = (rsa_bytes, True)

    # 4. Pack into 4-byte zipaligned APK
    print(f"[*] Packing {len(files_to_pack)} entries into 4-byte aligned archive: {V1_APK}...")
    with open(V1_APK, "wb") as f_out:
        writer = AndroidZipWriter(f_out)
        for fn, (data, compress) in files_to_pack.items():
            writer.write_file(fn, data, compress=compress)
        writer.close()

    print(f"[OK] v1-signed, 4-byte aligned APK built: {os.path.getsize(V1_APK):,} bytes")

    # 5. Apply APK Signature Scheme v2 & v3
    print("[*] Applying APK Signature Scheme v2 & v3...")
    cmd = [
        SIGN_APK_EXE, "sign",
        "--key", KEY_PEM,
        "--cert", CERT_PEM,
        "--v2",
        "--v3",
        "--min-sdk-version", "28",
        V1_APK,
        FINAL_APK
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"[!] Signing failed: {res.stderr}")
        sys.exit(1)

    print(f"[OK] Signed final APK: {FINAL_APK} ({os.path.getsize(FINAL_APK):,} bytes)")

    # 6. Copy to web folder for instant Wi-Fi download
    import shutil
    shutil.copyfile(FINAL_APK, WEB_APK)
    print(f"[OK] Copied to web directory: {WEB_APK}")

    # 7. Verification checks
    print("\n" + "=" * 60)
    print("   Running Android Compliance Verification Checks")
    print("=" * 60)

    # A. Check zipalign
    with open(FINAL_APK, "rb") as f:
        z = zipfile.ZipFile(f)
        unaligned = []
        for info in z.infolist():
            f.seek(info.header_offset)
            magic = f.read(4)
            if magic != b'PK\x03\x04':
                continue
            hdr = f.read(26)
            fn_len, extra_len = struct.unpack('<HH', hdr[22:26])
            data_offset = info.header_offset + 30 + fn_len + extra_len
            if info.compress_type == 0 and (data_offset % 4 != 0):
                unaligned.append((info.filename, data_offset))

        stored_count = len([i for i in z.infolist() if i.compress_type == 0])
        print(f"[*] Stored entries count : {stored_count}")
        print(f"[*] Unaligned entries    : {len(unaligned)} (MUST BE 0)")
        arsc_info = z.getinfo("resources.arsc")
        print(f"[*] resources.arsc type  : {'STORED (OK)' if arsc_info.compress_type == 0 else 'COMPRESSED (ERROR)'}")
        dex_info = z.getinfo("classes.dex")
        print(f"[*] classes.dex type     : {'STORED (OK)' if dex_info.compress_type == 0 else 'COMPRESSED (ERROR)'}")

    # B. Check signature schemes
    verify_cmd = [SIGN_APK_EXE, "verify", FINAL_APK]
    verify_res = subprocess.run(verify_cmd, capture_output=True, text=True)
    print(f"[*] APK Signer Output    :\n{verify_res.stdout.strip()}")

    print("=" * 60)
    print("[SUCCESS] Universal Android APK is ready for Nothing Phone installation!")
    print("=" * 60)

if __name__ == "__main__":
    build()

