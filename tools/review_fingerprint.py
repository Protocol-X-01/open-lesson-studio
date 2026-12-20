"""Bind the immutable columns and source evidence, leaving reviewer notes private."""
from hashlib import sha256
import json


IDENTITY_COLUMNS = ('Group', 'Source or component', 'Title, voice or declared licence', 'SHA-256')
REVIEW_COLUMNS = ('Status', 'Creator', 'Origin', 'Terms and evidence', 'Allowed uses',
                  'Attribution', 'Reviewer', 'Date')


def cell(text):
    """Keep formula-like values literal in spreadsheet applications."""
    return "'"+text if text.lstrip().startswith(('=', '+', '-', '@')) else text


def inventory_digest(html, components, rows, texts):
    # Sorting lets reviewers group the worksheet without breaking the check.
    content = dict(html=html, components=components, rows=sorted(rows), texts=sorted(texts))
    return sha256(json.dumps(content,sort_keys=True,separators=(',',':')).encode()).hexdigest()
