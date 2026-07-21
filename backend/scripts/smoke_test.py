"""Live HTTP smoke test against a running uvicorn instance (no TestClient)."""
import http.client
import io
import json
import time
from reportlab.pdfgen import canvas

HOST, PORT = "127.0.0.1", 8011
time.sleep(2)  # let uvicorn boot


def make_pdf(lines: list[str]) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    y = 780
    for ln in lines:
        c.drawString(80, y, ln)
        y -= 22
    c.save()
    return buf.getvalue()


def post_multipart(path: str, raw: bytes, filename: str):
    boundary = "----propfinboundary"
    head = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
        "Content-Type: application/pdf\r\n\r\n"
    ).encode()
    body = head + raw + f"\r\n--{boundary}--\r\n".encode()
    h = http.client.HTTPConnection(HOST, PORT)
    h.request("POST", path, body=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    r = h.getresponse()
    data = json.loads(r.read())
    h.close()
    return r.status, data


pdf = make_pdf([
    "City of Sydney Council",
    "12 Smith St, Surry Hills NSW 2010",
    "Total Amount Due: $1,250.00",
    "Due Date: 15/08/2025",
    "GST: $113.64",
    "Reference: SYD-12345",
])

print("== /api/stats (before) ==")
h = http.client.HTTPConnection(HOST, PORT)
h.request("GET", "/api/stats")
print(json.dumps(json.loads(h.getresponse().read()), indent=2))
h.close()

print("\n== POST /api/ingest ==")
status, data = post_multipart("/api/ingest", pdf, "council.pdf")
print("status:", status)
print(json.dumps(data, indent=2))

print("\n== /api/stats (after) ==")
h = http.client.HTTPConnection(HOST, PORT)
h.request("GET", "/api/stats")
print(json.dumps(json.loads(h.getresponse().read()), indent=2))
h.close()

print("\n== /api/bills ==")
h = http.client.HTTPConnection(HOST, PORT)
h.request("GET", "/api/bills")
bills = json.loads(h.getresponse().read())
print("bills returned:", len(bills))
h.close()

print("\nSMOKE TEST OK" if status == 200 and bills else "SMOKE TEST FAILED")
