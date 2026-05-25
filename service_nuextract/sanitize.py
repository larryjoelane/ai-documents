"""Input sanitizers for NuExtract.

NuExtract reliably mangles the dollar sign: "$2,000,000" comes back as
"000,000" (gguf) or "\\,000,000" (pytorch) — the model treats "$" as an
escape and eats the leading digit. Stripping "$" before the model sees it
sidesteps the bug; the field name (e.g. "each_occurrence") still conveys that
the value is currency.
"""

from __future__ import annotations


def strip_currency_symbols(text: str) -> str:
    """Remove characters NuExtract chokes on (currently just '$').

    Kept narrow on purpose: we only drop the symbol, leaving the digits,
    commas, and decimals intact so "$2,000,000" -> "2,000,000".
    """
    return text.replace("$", "")
