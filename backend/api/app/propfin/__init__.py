"""PropFin OS — Core AI Chain Spike.

Minimal, runnable proof-of-concept for the highest-risk hypothesis of the
PropFin OS design: can we reliably turn a raw Australian bill (PDF) into a
structured, property-linked record?

Chain:  OCR Agent -> Bill Parser Agent -> Property Matching Agent
        -> Dedup / Anomaly -> Confidence gate

The pipeline is backend-agnostic: a local text-extraction provider runs with
zero external keys (born-digital PDFs), while an Azure Document Intelligence
provider is wired for scans/photos once a key is supplied.
"""

__version__ = "0.1.0"
